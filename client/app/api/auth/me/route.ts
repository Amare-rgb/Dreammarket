import { queryOne } from "@/app/lib/db";
import { extractBearerToken, verifyAuthToken } from "@/app/lib/auth-token";
import { jsonWithCors, optionsResponse } from "@/app/lib/auth-cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string | null;
  phone: string | null;
  address: string | null;
  bio: string | null;
  created_at: string;
}

export async function OPTIONS(request: Request) {
  return optionsResponse(request);
}

export async function GET(request: Request) {
  try {
    const token = extractBearerToken(request);
    if (!token) {
      return jsonWithCors(
        { success: false, error: "No token provided" },
        { status: 401, request }
      );
    }

    const payload = await verifyAuthToken(token);
    if (!payload) {
      return jsonWithCors(
        { success: false, error: "Invalid or expired token" },
        { status: 401, request }
      );
    }

    const user = await queryOne<UserRow>(
      "SELECT id, name, email, role, avatar, phone, address, bio, created_at FROM users WHERE id = ? LIMIT 1",
      [payload.sub]
    );

    if (!user) {
      return jsonWithCors(
        { success: false, error: "User not found" },
        { status: 404, request }
      );
    }

    return jsonWithCors(
      {
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar ?? null,
          phone: user.phone ?? null,
          address: user.address ?? null,
          bio: user.bio ?? null,
          createdAt: user.created_at,
        },
      },
      { request }
    );
  } catch (error) {
    console.error("Me error:", error);
    return jsonWithCors(
      { success: false, error: "Failed to fetch user" },
      { status: 500, request }
    );
  }
}
