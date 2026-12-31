import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getSession, sbGet, sbGetUser, sbSignIn, sbSignOut, refreshSession } from "../lib/supabase.js";
import { clearPhotoUrlCache } from "../lib/storage.js";

const AuthContext = createContext(null);

function normalizeRole(role) {
  return role === "admin" || role === "editor" || role === "viewer" ? role : "viewer";
}

// Application permissions come from public.user_roles, protected by Supabase RLS.
// Never trust user_metadata/app_metadata for authorization decisions in the client.
export async function getUserRole(user) {
  if (!user || !user.id) return { role: "viewer", allowedModules: [] };
  try {
    var rows = await sbGet("user_roles", "user_id=eq." + encodeURIComponent(user.id) + "&select=role,allowed_modules");
    var row = Array.isArray(rows) && rows[0] ? rows[0] : null;
    return { role: normalizeRole(row ? row.role : "viewer"), allowedModules: row && Array.isArray(row.allowed_modules) ? row.allowed_modules : [] };
  } catch (_e) {
    // Fail closed if the application-role lookup cannot be completed.
    return { role: "viewer", allowedModules: [] };
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getSession());
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState("viewer");
  const [allowedModules, setAllowedModules] = useState([]);
  const [authLoading, setAuthLoading] = useState(true);

  async function applyUser(nextUser) {
    setUser(nextUser || null);
    if (!nextUser || !nextUser.id) {
      setUserRole("viewer"); setAllowedModules([]);
      return;
    }
    var access = await getUserRole(nextUser);
    setUserRole(access.role); setAllowedModules(access.allowedModules);
  }

  useEffect(function () {
    var active = true;
    var stored = getSession();
    if (!stored) { setAuthLoading(false); return function () { active = false; }; }
    sbGetUser(stored.access_token).then(async function (nextUser) {
      // An expired access token must not log the user out while a valid refresh token exists.
      if (!nextUser || !nextUser.id) {
        var fresh = await refreshSession();
        if (fresh && fresh.access_token) {
          stored = fresh;
          nextUser = fresh.user || await sbGetUser(fresh.access_token);
        }
      }
      if (!active) return;
      if (nextUser && nextUser.id) {
        setSession(stored);
        setUser(nextUser);
        var access = await getUserRole(nextUser);
        if (active) { setUserRole(access.role); setAllowedModules(access.allowedModules); }
      } else {
        setSession(null);
        setUser(null);
        setUserRole("viewer"); setAllowedModules([]);
      }
    }).catch(function () {
      if (active) { setSession(null); setUser(null); setUserRole("viewer"); setAllowedModules([]); }
    }).finally(function () {
      if (active) setAuthLoading(false);
    });
    return function () { active = false; };
  }, []);

  useEffect(function () {
    function onExpired() {
      clearPhotoUrlCache();
      setSession(null); setUser(null); setUserRole("viewer"); setAllowedModules([]);
    }
    window.addEventListener("hm-auth-expired", onExpired);
    return function () { window.removeEventListener("hm-auth-expired", onExpired); };
  }, []);

  async function login(email, password) {
    var nextSession = await sbSignIn(email, password);
    localStorage.setItem("hm_session", JSON.stringify(nextSession));
    var nextUser = nextSession.user || await sbGetUser(nextSession.access_token);
    setSession(nextSession);
    await applyUser(nextUser || null);
    return nextSession;
  }

  async function logout() {
    await sbSignOut(session && session.access_token);
    clearPhotoUrlCache();
    setSession(null); setUser(null); setUserRole("viewer"); setAllowedModules([]);
  }

  var role = normalizeRole(userRole);
  var value = useMemo(function () {
    return {
      session: session,
      user: user,
      userRole: role,
      allowedModules: allowedModules,
      canAccessModule: function (moduleKey) { return role === "admin" || allowedModules.indexOf(moduleKey) !== -1; },
      authLoading: authLoading,
      canEdit: role === "admin" || role === "editor",
      canDelete: role === "admin",
      isAdmin: role === "admin",
      login: login,
      logout: logout,
    };
  }, [session, user, role, allowedModules, authLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  var ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
