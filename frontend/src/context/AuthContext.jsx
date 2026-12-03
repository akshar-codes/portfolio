/* eslint-disable react-refresh/only-export-components */
import { createContext, useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import api from "../api/client";
import { API_ENDPOINTS } from "../constants/apiEndpoints";

export const AuthContext = createContext(null);

const SESSION_CACHE_KEY = "portfolio_admin_session_v1";
const SESSION_CACHE_TTL_MS = 5 * 60 * 1000;

function readCachedSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.verifiedAt !== "number") return null;
    if (Date.now() - parsed.verifiedAt > SESSION_CACHE_TTL_MS) {
      sessionStorage.removeItem(SESSION_CACHE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedSession(adminData) {
  try {
    sessionStorage.setItem(
      SESSION_CACHE_KEY,
      JSON.stringify({ admin: adminData ?? null, verifiedAt: Date.now() }),
    );
  } catch {
    // Ignore storage quota/privacy-mode errors.
  }
}

function clearCachedSession() {
  try {
    sessionStorage.removeItem(SESSION_CACHE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

/** authState: "idle" | "pending" | "authenticated" | "unauthenticated" | "error" */
export function AuthProvider({ children }) {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith("/admin");

  const initialCache = isAdminRoute ? readCachedSession() : null;
  const [authState, setAuthState] = useState(
    initialCache ? "authenticated" : isAdminRoute ? "pending" : "idle",
  );
  // { username, permissions? } — permissions is undefined until the
  // backend's GET /api/admin/verify starts returning one; see
  // PermissionsContext for how that's handled.
  const [admin, setAdmin] = useState(initialCache?.admin ?? null);
  const verifiedOnceRef = useRef(false);
  const inFlightVerifyRef = useRef(null);

  const verify = useCallback(async ({ background = false } = {}) => {
    if (inFlightVerifyRef.current) return inFlightVerifyRef.current;

    if (!background) {
      setAuthState("pending");
    }

    const request = (async () => {
      try {
        const { data } = await api.get(API_ENDPOINTS.adminVerify);
        if (data) {
          setAdmin(data);
          setAuthState("authenticated");
          writeCachedSession(data);
        } else {
          clearCachedSession();
          setAdmin(null);
          setAuthState("unauthenticated");
        }
        verifiedOnceRef.current = true;
      } catch (err) {
        if (!background || err.statusCode === 401) {
          clearCachedSession();
          setAdmin(null);
          setAuthState(err.statusCode === 401 ? "unauthenticated" : "error");
        }
      } finally {
        inFlightVerifyRef.current = null;
      }
    })();

    inFlightVerifyRef.current = request;
    return request;
  }, []);

  /* Verify once when entering an /admin route — public & preview routes skip it */
  useEffect(() => {
    if (!isAdminRoute || verifiedOnceRef.current) return;
    const cached = readCachedSession();
    queueMicrotask(() => {
      if (cached) {
        setAdmin(cached.admin ?? null);
        setAuthState("authenticated");
      }
      verify({ background: Boolean(cached) });
    });
  }, [isAdminRoute, verify]);

  /* api.js dispatches this event on every 401 response */
  useEffect(() => {
    const handler = () => {
      clearCachedSession();
      verifiedOnceRef.current = false;
      setAdmin(null);
      setAuthState("unauthenticated");
    };
    window.addEventListener("auth:unauthorized", handler);
    return () => window.removeEventListener("auth:unauthorized", handler);
  }, []);

  // Accepts optional admin data (e.g. the username just typed into the
  // login form) so the UI has something accurate to show immediately —
  // OTP completion returns no admin payload. The next `verify()` (on reload)
  // overwrites this with the server-confirmed value.
  const login = useCallback((adminData) => {
    const nextAdmin = adminData ?? null;
    setAdmin(nextAdmin);
    setAuthState("authenticated");
    verifiedOnceRef.current = true;
    writeCachedSession(nextAdmin);
  }, []);

  const logout = useCallback(() => {
    clearCachedSession();
    verifiedOnceRef.current = false;
    setAdmin(null);
    setAuthState("unauthenticated");
  }, []);

  return (
    <AuthContext.Provider value={{ authState, admin, login, logout, verify }}>
      {children}
    </AuthContext.Provider>
  );
}
