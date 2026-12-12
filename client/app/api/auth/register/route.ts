import bcrypt from "bcryptjs";
import crypto from "crypto";
import { queryOne, execute } from "@/app/lib/db";
import { jsonWithCors, optionsResponse } from "@/app/lib/auth-cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RegisterBody {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
  phone?: string;
}

const ALLOWED_ROLES = new Set(["USER", "SELLER", "FARMER", "ADMIN"]);

export async function OPTIONS(request: Request) {
  return optionsResponse(request);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RegisterBody;
    const name = (body.name || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const role = (body.role || "USER").toUpperCase();
    const phone = (body.phone || "").trim() || null;

    if (!name || !email || !password) {
      return jsonWithCors(
        { success: false, error: "Name, email, and password are required" },
        { status: 400, request }
      );
    }
    if (password.length < 6) {
      return jsonWithCors(
        { success: false, error: "Password must be at least 6 characters" },
        { status: 400, request }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonWithCors(
        { success: false, error: "Invalid email address" },
        { status: 400, request }
      );
    }

    const safeRole = ALLOWED_ROLES.has(role) ? role : "USER";

    const existing = await queryOne<{ id: string }>(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    if (existing) {
      return jsonWithCors(
        { success: false, error: "User with this email already exists" },
        { status: 409, request }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();

    await execute(
      `INSERT INTO users (id, name, email, password, phone, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [id, name, email, hashedPassword, phone, safeRole]
    );

    const user = await queryOne<Record<string, unknown>>(
      "SELECT id, name, email, role, avatar, phone, address, bio, created_at FROM users WHERE id = ? LIMIT 1",
      [id]
    );

    return jsonWithCors(
      {
        success: true,
        message: "User registered successfully",
        user: user
          ? {
              ...user,
              createdAt: user.created_at,
            }
          : { id, name, email, role: safeRole },
      },
      { status: 201, request }
    );
  } catch (error) {
    console.error("Register error:", error);
    return jsonWithCors(
      { success: false, error: "Registration failed" },
      { status: 500, request }
    );
  }
}
