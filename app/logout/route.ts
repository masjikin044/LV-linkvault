import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Dipakai saat akun terautentikasi tetapi nonaktif / profil hilang: sesi dibersihkan lalu kembali ke login.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const reason = request.nextUrl.searchParams.get("reason") === "inactive" ? "?error=inactive" : "";
  return NextResponse.redirect(new URL(`/login${reason}`, request.url));
}
