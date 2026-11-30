import { type NextRequest, NextResponse } from "next/server";

import { HOST_REFUSED_MESSAGE, HostGuard } from "./src/shared/host";

export const proxy = (request: NextRequest) => {
  if (HostGuard.isOwnHost(request.headers.get("host"), process.env.PORT)) return NextResponse.next();
  return new NextResponse(HOST_REFUSED_MESSAGE, { status: 403 });
};
