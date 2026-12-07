import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';
import logger from '../utils/logger';

// Lazy singleton — created once on first use
let _transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!_transporter) {
    _transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  }
  return _transporter;
}

interface OrderItem {
  name: string;
  quantity: number;
  unitPrice: number; // paise
}

interface OrderConfirmationPayload {
  to: string;
  customerName: string;
  orderNumber: string;
  items: OrderItem[];
  total: number; // paise
  shippingAddress: {
    line1: string;
    city: string;
    state: string;
    pincode: string;
  };
}

export async function sendOrderConfirmation(payload: OrderConfirmationPayload): Promise<void> {
  const { to, customerName, orderNumber, items, total, shippingAddress } = payload;

  const itemRows = items
    .map(
      (i) =>
        `<tr>
          <td style="padding:8px;border-bottom:1px solid #eee">${i.name}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${i.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:right">₹${(i.unitPrice / 100).toFixed(2)}</td>
        </tr>`,
    )
    .join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h2 style="color:#6B21A8">✨ Order Confirmed — Crystals For You</h2>
      <p>Hi ${customerName},</p>
      <p>Your order <strong>${orderNumber}</strong> has been confirmed!</p>
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr style="background:#F3E8FF">
            <th style="padding:8px;text-align:left">Product</th>
            <th style="padding:8px;text-align:center">Qty</th>
            <th style="padding:8px;text-align:right">Price</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding:8px;font-weight:bold;text-align:right">Total:</td>
            <td style="padding:8px;font-weight:bold;text-align:right">₹${(total / 100).toFixed(2)}</td>
          </tr>
        </tfoot>
      </table>
      <p><strong>Shipping to:</strong><br>
        ${shippingAddress.line1}<br>
        ${shippingAddress.city}, ${shippingAddress.state} — ${shippingAddress.pincode}
      </p>
      <p style="color:#888;font-size:12px">Thank you for shopping with Crystals For You 💜</p>
    </div>
  `;

  try {
    await getTransporter().sendMail({
      from: env.EMAIL_FROM,
      to,
      subject: `Order Confirmed: ${orderNumber} — Crystals For You`,
      html,
    });
    logger.info(`Order confirmation email sent: ${orderNumber}`);
  } catch (err) {
    // Log but don't throw — email failure must not break the payment flow
    logger.error('Failed to send order confirmation email:', err);
  }
}

export async function sendPasswordReset(
  to: string,
  resetToken: string,
  clientUrl: string,
): Promise<void> {
  const resetLink = `${clientUrl}/reset-password?token=${resetToken}`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
      <h2 style="color:#6B21A8">Reset Your Password</h2>
      <p>We received a request to reset your Crystals For You account password.</p>
      <p>Click the button below to set a new password. This link expires in <strong>1 hour</strong>.</p>
      <a href="${resetLink}"
         style="display:inline-block;background:#6B21A8;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">
        Reset Password
      </a>
      <p style="margin-top:16px">Or copy this link: <code>${resetLink}</code></p>
      <p style="color:#888;font-size:12px">If you didn't request this, you can safely ignore this email.</p>
    </div>
  `;

  try {
    await getTransporter().sendMail({
      from: env.EMAIL_FROM,
      to,
      subject: 'Reset your Crystals For You password',
      html,
    });
  } catch (err) {
    logger.error('Failed to send password reset email:', err);
    throw err; // Throw here — caller needs to know so they can surface an error
  }
}
