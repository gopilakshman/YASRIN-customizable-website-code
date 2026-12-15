
import React, { useState, useEffect } from "react";
import { supabase } from "./lib/supabase";
import {
  X, User, LogOut, Lock,
  ShoppingBag, Heart, MapPin, Settings, Mail,
  Trash2
} from "lucide-react";

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);

export default function Profile({
  user,
  onClose,
  wishlistProducts = [],
  onRemoveWishlist
}) {
  const [activeTab, setActiveTab] = useState("profile");
  const [name, setName] = useState(
    user?.user_metadata?.full_name || ""
  );
  const [avatar] = useState(
    user?.user_metadata?.avatar_url ||
    "https://bookxnjaxcxmfpjqrvee.supabase.co/storage/v1/object/public/avatars/Logo%20for%20yasrin.png"
  );

  const [newEmail, setNewEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [savedProducts, setSavedProducts] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const menu = [
    { id: "profile", label: "My Profile", icon: User },
    { id: "orders", label: "My Orders", icon: ShoppingBag },
    { id: "wishlist", label: "My Wishlist", icon: Heart },
    { id: "addresses", label: "My Addresses", icon: MapPin },
    { id: "settings", label: "Account Settings", icon: Settings },
  ];

  // LOAD CUSTOMER WISHLIST
  async function loadWishlist() {
    if (!user?.id) return;

    setWishlistLoading(true);

    const { data, error } = await supabase
      .from("wishlists")
      .select(`
        product_id,
        product:products (
          id,
          name,
          category,
          price,
          old_price,
          image,
          description
        )
      `)
      .eq("user_id", user.id);

    if (error) {
      setMessage("Unable to load wishlist: " + error.message);
      setSavedProducts([]);
    } else {
      setSavedProducts(
        (data || [])
          .filter((item) => item.product)
          .map((item) => item.product)
      );
    }

    setWishlistLoading(false);
  }

  useEffect(() => {
    if (activeTab === "wishlist") {
      loadWishlist();
    }
  }, [activeTab, user?.id]);

  // SAVE PROFILE
  async function saveProfile(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.updateUser({
      data: { full_name: name }
    });

    setLoading(false);
    setMessage(
      error ? error.message : "Profile updated successfully!"
    );
  }

  // CHANGE PASSWORD
  async function changePassword() {
    const newPassword = prompt(
      "Enter your new password (minimum 8 characters):"
    );

    if (!newPassword) return;

    if (newPassword.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });

    setLoading(false);
    setMessage(
      error ? error.message : "Password changed successfully!"
    );
  }

  // CHANGE EMAIL
  async function changeEmail(e) {
    e.preventDefault();

    const email = newEmail.trim();

    if (!email) {
      setMessage("Please enter your new email address.");
      return;
    }

    if (email.toLowerCase() === user?.email?.toLowerCase()) {
      setMessage("This is already your current email address.");
      return;
    }

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.updateUser({
      email
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
    } else {
      setNewEmail("");
      setMessage(
        "Confirmation email sent! Please check your new email address and follow the confirmation link."
      );
    }
  }

  // REMOVE WISHLIST ITEM
  async function removeWishlistItem(productId) {
    if (onRemoveWishlist) {
      await onRemoveWishlist(productId);
    } else {
      const { error } = await supabase
        .from("wishlists")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", productId);

      if (error) {
        setMessage(error.message);
        return;
      }
    }

    setSavedProducts((old) =>
      old.filter((product) => product.id !== productId)
    );
  }

  // LOGOUT
  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="profile-overlay">
      <div className="profile-dashboard">

        <aside className="profile-sidebar">
          <div className="profile-brand">YASRIN</div>
          <p className="profile-subtitle">MY ACCOUNT</p>

          {menu.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={
                  activeTab === item.id
                    ? "profile-menu active"
                    : "profile-menu"
                }
                onClick={() => {
                  setActiveTab(item.id);
                  setMessage("");
                }}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}

          <button className="profile-menu logout" onClick={logout}>
            <LogOut size={18} /> Sign Out
          </button>
        </aside>

        <main className="profile-content">
          <button className="profile-close" onClick={onClose}>
            <X />
          </button>

          {activeTab === "profile" && (
            <>
              <p className="profile-eyebrow">YOUR ACCOUNT</p>
              <h2>My Profile</h2>

              <div className="profile-picture">
                {avatar ? (
                  <img src={avatar} alt="Profile" />
                ) : (
                  <div className="default-avatar">
                    <User size={45} strokeWidth={1.3} />
                  </div>
                )}
              </div>

              <form className="profile-form" onSubmit={saveProfile}>
                <label>Full Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                />

                <label>Email Address</label>
                <input value={user?.email || ""} disabled />

                <label>Password</label>
                <div className="password-display">
                  <span>••••••••</span>
                  <button type="button" onClick={changePassword}>
                    <Lock size={15} /> Change
                  </button>
                </div>

                <button type="submit" disabled={loading}>
                  {loading ? "SAVING..." : "SAVE CHANGES"}
                </button>
              </form>
            </>
          )}

          {activeTab === "orders" && (
            <>
              <h2>My Orders</h2>
              <p>
                Your order history will appear here once checkout
                and order storage are connected.
              </p>
            </>
          )}

          {activeTab === "wishlist" && (
            <>
              <p className="profile-eyebrow">YOUR SAVED COLLECTION</p>
              <h2>My Wishlist</h2>

              {wishlistLoading ? (
                <p>Loading your saved products...</p>
              ) : savedProducts.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 10px" }}>
                  <Heart size={38} strokeWidth={1.2} />
                  <h3>Your wishlist is empty</h3>
                  <p>Tap the heart on a product to save it here.</p>
                </div>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
                    gap: "20px",
                    marginTop: "25px"
                  }}
                >
                  {savedProducts.map((product) => (
                    <div key={product.id} style={{ minWidth: 0 }}>
                      <div style={{ position: "relative" }}>
                        <img
                          src={product.image}
                          alt={product.name}
                          style={{
                            width: "100%",
                            height: "190px",
                            objectFit: "cover",
                            display: "block"
                          }}
                        />

                        <button
                          type="button"
                          onClick={() => removeWishlistItem(product.id)}
                          aria-label="Remove from wishlist"
                          style={{
                            position: "absolute",
                            top: "8px",
                            right: "8px",
                            background: "#fff",
                            border: "none",
                            borderRadius: "50%",
                            padding: "8px",
                            cursor: "pointer"
                          }}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>

                      <p className="category">{product.category}</p>
                      <h3>{product.name}</h3>
                      <p className="price">{money(product.price)}</p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === "addresses" && (
            <>
              <h2>My Addresses</h2>
              <p>
                Your delivery addresses will appear here once
                address management is connected.
              </p>
            </>
          )}

          {activeTab === "settings" && (
            <>
              <p className="profile-eyebrow">SECURITY & PREFERENCES</p>
              <h2>Account Settings</h2>
              <p>Manage your YASRIN account and security settings.</p>

              <div className="account-setting-section">
                <h3>
                  <Lock size={18} /> Password
                </h3>
                <p>Keep your account secure with a strong password.</p>
                <button
                  type="button"
                  onClick={changePassword}
                  disabled={loading}
                >
                  Change Password
                </button>
              </div>

              <div className="account-setting-section">
                <h3>
                  <Mail size={18} /> Email Address
                </h3>

                <p>
                  Current email: <strong>{user?.email}</strong>
                </p>

                <form onSubmit={changeEmail}>
                  <label>New Email Address</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="Enter your new email address"
                    required
                  />

                  <button type="submit" disabled={loading}>
                    {loading ? "PLEASE WAIT..." : "UPDATE EMAIL ADDRESS"}
                  </button>
                </form>
              </div>
            </>
          )}

          {message && (
            <p className="profile-message" role="status">
              {message}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}
