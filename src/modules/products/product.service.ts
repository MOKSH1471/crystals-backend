import slugify from 'slugify';
import { Types } from 'mongoose';
import { Product } from './product.model';
import { Category } from '../categories/category.model';
import { AppError, ErrorCodes } from '../../utils/apiResponse';
import { uploadImage, deleteImage } from '../../services/cloudinary.service';
import type {
  CreateProductInput,
  UpdateProductInput,
  StockAdjustmentInput,
  ProductQueryInput,
} from './product.schema';
import { InventoryLog } from '../inventory/inventory.model';

function makeSlug(name: string): string {
  return slugify(name, { lower: true, strict: true });
}

// ── List / search products (public) ──────────────────────────────────────────

export async function listProducts(query: Partial<ProductQueryInput> = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

  const {
    category,
    search,
    minPrice,
    maxPrice,
    sort,
    featured,
  } = query;

  const filter: Record<string, unknown> = { isActive: true, isDeleted: false };

  if (category) {
    if (Types.ObjectId.isValid(category)) {
      filter['categoryIds'] = new Types.ObjectId(category);
    } else {
      // Resolve category slug to category _id
      const foundCategory = await Category.findOne({ slug: category, isDeleted: { $ne: true } });
      if (foundCategory) {
        filter['categoryIds'] = foundCategory._id;
      } else {
        // Slug not found -> return empty result set
        return {
          products: [],
          pagination: { total: 0, page, limit, totalPages: 0 },
        };
      }
    }
  }

  if (search) {
    filter['$text'] = { $search: search };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter['price'] = {};
    if (minPrice !== undefined) (filter['price'] as Record<string, number>)['$gte'] = minPrice;
    if (maxPrice !== undefined) (filter['price'] as Record<string, number>)['$lte'] = maxPrice;
  }

  if (featured === true) {
    filter['isFeatured'] = true;
  }

  const sortMap: Record<string, Record<string, 1 | -1>> = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    newest: { createdAt: -1 },
    rating: { ratingAverage: -1 },
    popular: { ratingCount: -1 },
  };
  const sortOption = sortMap[sort ?? 'newest'] ?? { createdAt: -1 };

  const skip = (page - 1) * limit;
  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .select('-isDeleted'),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// ── Get single product by slug (public) ──────────────────────────────────────

export async function getProductBySlug(slug: string) {
  const product = await Product.findOne({ slug, isActive: true, isDeleted: false })
    .populate('categoryIds', 'name slug');
  if (!product) throw new AppError(ErrorCodes.NOT_FOUND, 'Product not found', 404);
  return product;
}

// ── Create product (admin/staff) ──────────────────────────────────────────────

export async function createProduct(input: CreateProductInput) {
  const slug = makeSlug(input.name);
  const existing = await Product.findOne({ $or: [{ slug }, { sku: input.sku }] });
  if (existing) {
    throw new AppError(ErrorCodes.CONFLICT, 'A product with this name or SKU already exists', 409);
  }

  const product = await Product.create({
    ...input,
    slug,
    categoryIds: input.categoryIds.map((id) => new Types.ObjectId(id)),
  });
  return product;
}

// ── Update product (admin/staff) ──────────────────────────────────────────────

export async function updateProduct(id: string, input: UpdateProductInput) {
  const updateData: Record<string, unknown> = { ...input };
  if (input.name) updateData['slug'] = makeSlug(input.name);
  if (input.categoryIds) {
    updateData['categoryIds'] = input.categoryIds.map((cid) => new Types.ObjectId(cid));
  }

  const product = await Product.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: updateData },
    { new: true, runValidators: true },
  );
  if (!product) throw new AppError(ErrorCodes.NOT_FOUND, 'Product not found', 404);
  return product;
}

// ── Soft delete product (admin only) ─────────────────────────────────────────

export async function deleteProduct(id: string): Promise<void> {
  const result = await Product.updateOne(
    { _id: id, isDeleted: false },
    { isDeleted: true, isActive: false },
  );
  if (result.matchedCount === 0) {
    throw new AppError(ErrorCodes.NOT_FOUND, 'Product not found', 404);
  }
}

// ── Stock adjustment (admin/staff) ────────────────────────────────────────────

export async function adjustStock(
  productId: string,
  input: StockAdjustmentInput,
  adjustedBy: string,
) {
  const product = await Product.findOne({ _id: productId, isDeleted: false });
  if (!product) throw new AppError(ErrorCodes.NOT_FOUND, 'Product not found', 404);

  const newStock = product.stock + input.adjustment;
  if (newStock < 0) {
    throw new AppError(ErrorCodes.INVALID_REQUEST, 'Adjustment would result in negative stock', 400);
  }

  await Product.updateOne({ _id: productId }, { $set: { stock: newStock } });

  // Write inventory audit log
  await InventoryLog.create({
    productId: new Types.ObjectId(productId),
    adjustment: input.adjustment,
    stockBefore: product.stock,
    stockAfter: newStock,
    reason: input.reason,
    adjustedBy: new Types.ObjectId(adjustedBy),
  });

  return { stock: newStock };
}

// ── Upload image ──────────────────────────────────────────────────────────────

export async function addProductImage(
  productId: string,
  buffer: Buffer,
  mimeType: string,
  alt?: string,
) {
  const product = await Product.findOne({ _id: productId, isDeleted: false });
  if (!product) throw new AppError(ErrorCodes.NOT_FOUND, 'Product not found', 404);

  const uploaded = await uploadImage(buffer, mimeType, 'crystalsforyou/products');

  const sortOrder = product.images.length;
  product.images.push({
    _id: new Types.ObjectId(),
    url: uploaded.url,
    publicId: uploaded.publicId,
    alt,
    sortOrder,
  });
  await product.save();
  return product.images;
}

// ── Remove image ──────────────────────────────────────────────────────────────

export async function removeProductImage(productId: string, imageId: string) {
  const product = await Product.findOne({ _id: productId, isDeleted: false });
  if (!product) throw new AppError(ErrorCodes.NOT_FOUND, 'Product not found', 404);

  const image = product.images.id(imageId);
  if (!image) throw new AppError(ErrorCodes.NOT_FOUND, 'Image not found', 404);

  const publicId = image.publicId;
  image.deleteOne();
  await product.save();

  // Delete from Cloudinary (after DB update succeeds)
  await deleteImage(publicId);

  return product.images;
}
