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

// The Prisma `Role` enum only allows USER and ADMIN. Public registration
// always creates USER accounts — never trust a client-supplied role.
const PUBLIC_ROLE = "USER";

export async function OPTIONS(request: Request) {
  return optionsResponse(request);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RegisterBody;
    const name = (body.name || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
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

    const safeRole = PUBLIC_ROLE;

    const existing = await queryOne<{ id: string }>(
      "SELECT id FROM users WHERE email = $1 LIMIT 1",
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
      `INSERT INTO users (id, name, email, password, phone, role, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6::"Role", NOW(), NOW())`,
      [id, name, email, hashedPassword, phone, safeRole]
    );

    const user = await queryOne<Record<string, unknown>>(
      'SELECT id, name, email, role, avatar, phone, address, bio, "createdAt" FROM users WHERE id = $1 LIMIT 1',
      [id]
    );

    return jsonWithCors(
      {
        success: true,
        message: "User registered successfully",
        user: user
          ? {
              ...user,
              createdAt: user.createdAt,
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
