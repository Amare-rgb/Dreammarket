import bcrypt from "bcryptjs";
import { queryOne } from "@/app/lib/db";
import { signAuthToken } from "@/app/lib/auth-token";
import { jsonWithCors, optionsResponse } from "@/app/lib/auth-cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface LoginBody {
  email?: string;
  password?: string;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  password: string | null;
  role: string;
  avatar: string | null;
  phone: string | null;
  address: string | null;
  bio: string | null;
  created_at: string;
}

function toClientUser(row: UserRow) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    avatar: row.avatar ?? null,
    phone: row.phone ?? null,
    address: row.address ?? null,
    bio: row.bio ?? null,
    createdAt: row.created_at,
  };
}

export async function OPTIONS(request: Request) {
  return optionsResponse(request);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as LoginBody;
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return jsonWithCors(
        { success: false, error: "Email and password are required" },
        { status: 400, request }
      );
    }

    const user = await queryOne<UserRow>(
      "SELECT * FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    if (!user || !user.password) {
      return jsonWithCors(
        { success: false, error: "Invalid email or password" },
        { status: 401, request }
      );
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return jsonWithCors(
        { success: false, error: "Invalid email or password" },
        { status: 401, request }
      );
    }

    const token = await signAuthToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    return jsonWithCors(
      {
        success: true,
        message: "Login successful",
        token,
        user: toClientUser(user),
      },
      { request }
    );
  } catch (error) {
    console.error("Login error:", error);
    return jsonWithCors(
      { success: false, error: "Login failed" },
      { status: 500, request }
    );
  }
}
