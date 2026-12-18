/**
 * DREAM CART BD — AUTH STORE
 * Manages authenticated user session across Customer, Reseller, Wholesaler, and Admin/Worker accounts.
 */

class AuthStore {
  constructor() {
    this.user = null;
    this.token = null;
    this.accountType = "GUEST"; // 'GUEST', 'CUSTOMER', 'RESELLER', 'WHOLESALER', 'ADMIN'
    this.listeners = [];
    this.load();
  }

  load() {
    try {
      const stored = localStorage.getItem("dcbd_auth");
      if (stored) {
        const parsed = JSON.parse(stored);
        this.user = parsed.user || null;
        this.token = parsed.token || null;
        this.accountType = parsed.accountType || (this.user ? this.user.account_type || "CUSTOMER" : "GUEST");
      }
    } catch (e) {
      this.user = null;
      this.token = null;
      this.accountType = "GUEST";
    }
  }

  save(silent = false) {
    try {
      if (this.user && this.token) {
        localStorage.setItem(
          "dcbd_auth",
          JSON.stringify({
            user: this.user,
            token: this.token,
            accountType: this.accountType
          })
        );
      } else {
        localStorage.removeItem("dcbd_auth");
      }
    } catch (e) {}
    if (!silent) {
      this.notify();
    }
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    this.listeners.forEach(l => l(this));
  }

  setUser(user, token, accountType, silent = false) {
    this.user = user;
    this.token = token || "TOKEN-" + Math.floor(Math.random() * 1000000);
    this.accountType = accountType || (user ? user.account_type || "CUSTOMER" : "GUEST");
    this.save(silent);
  }

  logout(silent = false) {
    this.user = null;
    this.token = null;
    this.accountType = "GUEST";
    this.save(silent);
  }

  isAuthenticated() {
    return !!this.token && !!this.user;
  }

  normalizePhone(val) {
    let digits = String(val || "").replace(/\D/g, "");
    if (digits.length === 13 && digits.startsWith("880")) digits = digits.slice(2);
    else if (digits.length > 11 && digits.startsWith("88")) digits = digits.slice(2);
    return digits.length >= 11 ? digits.slice(-11) : digits;
  }

  normalizeEmail(val) {
    const e = String(val || "").trim().toLowerCase();
    return e.includes("@") ? e : "";
  }

  getStrictRole() {
    if (!this.isAuthenticated()) return "GUEST";
    return String(this.accountType || this.user?.account_type || "GUEST").toUpperCase();
  }

  canAccessPortal(requiredRole) {
    return this.isAuthenticated() && this.getStrictRole() === String(requiredRole || "").toUpperCase();
  }

  isCustomer() {
    return this.canAccessPortal("CUSTOMER");
  }

  isReseller() {
    return this.canAccessPortal("RESELLER");
  }

  isWholesaler() {
    return this.canAccessPortal("WHOLESALER");
  }

  isAdmin() {
    return this.canAccessPortal("ADMIN");
  }

  getAccountType() {
    return this.accountType || "GUEST";
  }

  getUserDisplayName() {
    if (!this.user) return "";
    return this.user.name || this.user.Name || this.user.shop_name || this.user.user_name || "সম্মানিত সদস্য";
  }
}

export const authStore = new AuthStore();
