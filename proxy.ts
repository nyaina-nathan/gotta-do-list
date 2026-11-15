import { NextRequest, NextResponse } from "next/server";
import {
    REFRESH_COOKIE_NAME,
    buildClearSessionCookie,
    verifySession,
} from "./libs/auth";

const SESSION_COOKIE_NAME = 'session';

type RefreshResult = {
    userId: string;
    cookieHeader: string;
    setCookies: string[];
};

function withCookie(cookieHeader: string, name: string, value: string): string {
    const pairs = cookieHeader
        .split(';')
        .map((pair) => pair.trim())
        .filter((pair) => pair && pair.slice(0, pair.indexOf('=')) !== name);
    pairs.push(`${name}=${value}`);
    return pairs.join('; ');
}

function parseSetCookie(setCookie: string): { name: string; value: string } | null {
    const pair = setCookie.split(';')[0]?.trim();
    if (!pair) return null;
    const separator = pair.indexOf('=');
    if (separator === -1) return null;
    return { name: pair.slice(0, separator), value: pair.slice(separator + 1) };
}

async function refreshAccessToken(
    req: NextRequest,
    cookieHeader: string
): Promise<RefreshResult | null> {
    let response: Response;
    try {
        response = await fetch(new URL('/api/auth/refresh', req.url), {
            method: 'POST',
            headers: { cookie: cookieHeader },
            cache: 'no-store',
        });
    } catch {
        return null;
    }

    if (response.status !== 204) {
        return null;
    }

    const setCookies = response.headers.getSetCookie();
    let updatedCookieHeader = cookieHeader;
    let userId: string | null = null;

    for (const header of setCookies) {
        const cookie = parseSetCookie(header);
        if (!cookie) continue;

        updatedCookieHeader = withCookie(updatedCookieHeader, cookie.name, cookie.value);

        if (cookie.name === SESSION_COOKIE_NAME) {
            try {
                userId = (await verifySession(cookie.value)).sub;
            } catch {
                return null;
            }
        }
    }

    if (!userId) {
        return null;
    }

    return { userId, cookieHeader: updatedCookieHeader, setCookies };
}

const proxy = async (req: NextRequest) => {
    const { pathname } = req.nextUrl;
    const originalCookieHeader = req.headers.get('cookie') ?? '';
    let cookieHeader = originalCookieHeader;
    let setCookies: string[] = [];

    const sessionToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    let userId: string | null = null;
    if (sessionToken) {
        try {
            userId = (await verifySession(sessionToken)).sub;
        } catch {
            userId = null;
        }
    }

    if (!userId && req.cookies.get(REFRESH_COOKIE_NAME)?.value) {
        const refreshed = await refreshAccessToken(req, originalCookieHeader);
        if (refreshed) {
            userId = refreshed.userId;
            cookieHeader = refreshed.cookieHeader;
            setCookies = refreshed.setCookies;
        }
    }

    const appendCookies = (res: NextResponse) => {
        for (const cookie of setCookies) {
            res.headers.append('Set-Cookie', cookie);
        }
        return res;
    };

    if (pathname === '/login') {
        if (userId) {
            return appendCookies(NextResponse.redirect(new URL('/', req.url)));
        }
        return NextResponse.next();
    }

    if (!userId) {
        const res = NextResponse.redirect(new URL('/login', req.url));
        if (sessionToken) {
            res.headers.append('Set-Cookie', buildClearSessionCookie());
        }
        return res;
    }

    const requestHeaders = new Headers(req.headers);
    if (cookieHeader !== originalCookieHeader) {
        requestHeaders.set('cookie', cookieHeader);
    }
    requestHeaders.set('x-user-id', userId);

    return appendCookies(NextResponse.next({
        request: { headers: requestHeaders },
    }));
};

export default proxy;

export const config = {
    matcher: [
        '/((?!api/auth/(?:login|register|refresh)|_next/static|_next/image|favicon.ico|icon.png).*)',
    ],
};
