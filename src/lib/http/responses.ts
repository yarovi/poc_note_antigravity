import { NextResponse } from "next/server";

export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  errors?: Record<string, string>;
}

function problem(
  status: number,
  title: string,
  detail: string,
  instance: string,
  errors?: Record<string, string>
): NextResponse {
  const body: ProblemDetail = {
    type: "about:blank",
    title,
    status,
    detail,
    instance,
    ...(errors !== undefined && { errors }),
  };
  return NextResponse.json(body, {
    status,
    headers: { "Content-Type": "application/problem+json" },
  });
}

export function okResponse(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function createdResponse(data: unknown): NextResponse {
  return NextResponse.json(data, { status: 201 });
}

export function noContentResponse(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

export function validationErrorResponse(
  instance: string,
  errors: Record<string, string>,
  detail = "Los datos proporcionados no son válidos."
): NextResponse {
  return problem(400, "Validation Error", detail, instance, errors);
}

export function badRequestResponse(instance: string, detail: string): NextResponse {
  return problem(400, "Bad Request", detail, instance);
}

export function unauthorizedResponse(instance: string): NextResponse {
  const body: ProblemDetail = {
    type: "about:blank",
    title: "Unauthorized",
    status: 401,
    detail: "Autenticación requerida.",
    instance,
  };
  return new NextResponse(JSON.stringify(body), {
    status: 401,
    headers: {
      "Content-Type": "application/problem+json",
      "WWW-Authenticate": 'Basic realm="Notes Manager"',
    },
  });
}

export function notFoundResponse(instance: string): NextResponse {
  return problem(404, "Not Found", "El recurso solicitado no existe.", instance);
}

export function internalErrorResponse(instance: string): NextResponse {
  return problem(500, "Internal Server Error", "Se produjo un error interno.", instance);
}
