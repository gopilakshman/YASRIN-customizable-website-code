
import React, { useState } from "react";
import { supabase } from "./lib/supabase";
import {
  X, User, LogOut, Lock,
  ShoppingBag, Heart, MapPin, Settings, Mail
} from "lucide-react";

export default function Profile({ user, onClose }) {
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

  const menu = [
    { id: "profile", label: "My Profile", icon: User },
    { id: "orders", label: "My Orders", icon: ShoppingBag },
    { id: "wishlist", label: "My Wishlist", icon: Heart },
    { id: "addresses", label: "My Addresses", icon: MapPin },
    { id: "settings", label: "Account Settings", icon: Settings },
  ];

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
      email: email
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

          {menu.map(item => {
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
                  onChange={e => setName(e.target.value)}
                  placeholder="Your full name"
                />

                <label>Email Address</label>
                <input value={user?.email || ""} disabled />

                <label>Password</label>
                <div className="password-display">
                  <span>••••••••</span>
                  <button
                    type="button"
                    onClick={changePassword}
                  >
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
              <h2>My Wishlist</h2>
              <p>
                Your saved products will appear here once wishlist
                storage is connected.
              </p>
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
                    onChange={e => setNewEmail(e.target.value)}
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
