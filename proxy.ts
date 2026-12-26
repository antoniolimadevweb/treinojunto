import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Roda antes de cada página: renova o login e manda para /login quem não entrou.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const rota = request.nextUrl.pathname;
  // Rotinas do servidor e arquivos do aplicativo têm a própria proteção ou são públicos.
  if (rota.startsWith("/api/") || rota === "/sw.js" || rota === "/manifest.webmanifest") return response;
  const areaAluno = rota === "/aluno" || rota.startsWith("/aluno/");
  const publica = rota === "/login" || rota === "/privacidade" || rota === "/aluno/entrar";
  const ehAluno = user?.user_metadata?.papel === "aluno";

  function ir(caminho: string) {
    const url = request.nextUrl.clone();
    url.pathname = caminho;
    return NextResponse.redirect(url);
  }

  if (!user) {
    if (publica) return response;
    return ir(areaAluno ? "/aluno/entrar" : "/login");
  }
  if (rota === "/login" || rota === "/aluno/entrar") return ir(ehAluno ? "/aluno" : "/");
  if (ehAluno && !areaAluno && rota !== "/privacidade") return ir("/aluno");
  if (!ehAluno && areaAluno) return ir("/");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
