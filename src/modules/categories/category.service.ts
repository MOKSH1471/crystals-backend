import slugify from 'slugify';
import { Category } from './category.model';
import { Product } from '../products/product.model';
import { AppError, ErrorCodes } from '../../utils/apiResponse';
import type { CreateCategoryInput, UpdateCategoryInput } from './category.schema';

// The six real categories from the live site
const SEED_CATEGORIES = [
  { name: 'Bracelets & Jewellery', sortOrder: 1 },
  { name: 'Gift & Combos', sortOrder: 2 },
  { name: 'Healing Crystals', sortOrder: 3 },
  { name: 'Pyrite Collection', sortOrder: 4 },
  { name: 'Spiritual & Meditation Crystals', sortOrder: 5 },
  { name: 'Wealth & Prosperity Crystals', sortOrder: 6 },
];

export async function seedCategories(): Promise<void> {
  for (const cat of SEED_CATEGORIES) {
    const slug = slugify(cat.name, { lower: true, strict: true });
    await Category.updateOne(
      { slug },
      { $setOnInsert: { name: cat.name, slug, sortOrder: cat.sortOrder, isActive: true, isDeleted: false } },
      { upsert: true },
    );
  }
}

function makeSlug(name: string): string {
  return slugify(name, { lower: true, strict: true });
}

export async function listCategories() {
  return Category.find({ isActive: true, isDeleted: { $ne: true } }).sort({ sortOrder: 1, name: 1 });
}

export async function createCategory(input: CreateCategoryInput) {
  const slug = makeSlug(input.name);
  const exists = await Category.findOne({ slug, isDeleted: false });
  if (exists) {
    throw new AppError(ErrorCodes.CONFLICT, 'A category with this name already exists', 409);
  }
  return Category.create({ ...input, slug });
}

export async function updateCategory(id: string, input: UpdateCategoryInput) {
  const updateData: Record<string, unknown> = { ...input };
  if (input.name) {
    updateData['slug'] = makeSlug(input.name);
  }

  const category = await Category.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: updateData },
    { new: true, runValidators: true },
  );
  if (!category) throw new AppError(ErrorCodes.NOT_FOUND, 'Category not found', 404);
  return category;
}

export async function deleteCategory(id: string): Promise<void> {
  const category = await Category.findOne({ _id: id, isDeleted: false });
  if (!category) throw new AppError(ErrorCodes.NOT_FOUND, 'Category not found', 404);

  // Block deletion if active products reference this category
  const activeProductCount = await Product.countDocuments({
    categoryIds: category._id,
    isActive: true,
    isDeleted: false,
  });
  if (activeProductCount > 0) {
    throw new AppError(
      ErrorCodes.CONFLICT,
      `Cannot delete category — ${activeProductCount} active product(s) still reference it`,
      409,
    );
  }

  await Category.updateOne({ _id: id }, { isDeleted: true, isActive: false });
}
