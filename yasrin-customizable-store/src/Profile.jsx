
import React, { useState, useEffect } from "react";
import { supabase } from "./lib/supabase";
import {
  X, User, LogOut, Lock,
  ShoppingBag, Heart, MapPin, Settings, Mail,
  Trash2, Plus, Edit2, Save
} from "lucide-react";

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);

const emptyAddress = {
  customer_name: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  city: "",
  district: "",
  state: "Tamil Nadu",
  postal_code: ""
};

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

  const [addresses, setAddresses] = useState([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [addressForm, setAddressForm] = useState(emptyAddress);

  const menu = [
    { id: "profile", label: "My Profile", icon: User },
    { id: "orders", label: "My Orders", icon: ShoppingBag },
    { id: "wishlist", label: "My Wishlist", icon: Heart },
    { id: "addresses", label: "My Addresses", icon: MapPin },
    { id: "settings", label: "Account Settings", icon: Settings }
  ];

  // LOAD WISHLIST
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
    if (activeTab === "wishlist") loadWishlist();
  }, [activeTab, user?.id]);

  // LOAD SAVED ADDRESSES
  async function loadAddresses() {
    if (!user?.id) return;

    setAddressLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("customer_addresses")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Unable to load addresses: " + error.message);
      setAddresses([]);
    } else {
      setAddresses(data || []);
    }

    setAddressLoading(false);
  }

  useEffect(() => {
    if (activeTab === "addresses") loadAddresses();
  }, [activeTab, user?.id]);

  // SAVE OR UPDATE ADDRESS
  async function saveAddress(e) {
    e.preventDefault();

    if (!user?.id) return;

    setLoading(true);
    setMessage("");

    const payload = {
      ...addressForm,
      user_id: user.id
    };

    let result;

    if (editingAddress) {
      result = await supabase
        .from("customer_addresses")
        .update(payload)
        .eq("id", editingAddress)
        .eq("user_id", user.id);
    } else {
      result = await supabase
        .from("customer_addresses")
        .insert(payload);
    }

    setLoading(false);

    if (result.error) {
      setMessage("Unable to save address: " + result.error.message);
      return;
    }

    setMessage("Address saved successfully!");
    setAddressForm(emptyAddress);
    setAddressFormOpen(false);
    setEditingAddress(null);

    await loadAddresses();
  }

  // EDIT ADDRESS
  function editAddress(address) {
    setAddressForm({
      customer_name: address.customer_name || "",
      phone: address.phone || "",
      address_line1: address.address_line1 || "",
      address_line2: address.address_line2 || "",
      city: address.city || "",
      district: address.district || "",
      state: address.state || "Tamil Nadu",
      postal_code: address.postal_code || ""
    });

    setEditingAddress(address.id);
    setAddressFormOpen(true);
    setMessage("");
  }

  // DELETE ADDRESS
  async function deleteAddress(id) {
    if (!window.confirm("Are you sure you want to delete this address?")) {
      return;
    }

    const { error } = await supabase
      .from("customer_addresses")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setMessage("Unable to delete address: " + error.message);
      return;
    }

    setAddresses((old) => old.filter((item) => item.id !== id));
    setMessage("Address deleted successfully.");
  }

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

    const { error } = await supabase.auth.updateUser({ email });

    setLoading(false);

    if (error) {
      setMessage(error.message);
    } else {
      setNewEmail("");
      setMessage(
        "Confirmation email sent! Please check your new email address."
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
                  setAddressFormOpen(false);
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
              <p>Your order history will appear here once checkout is connected.</p>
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
              <p className="profile-eyebrow">DELIVERY DETAILS</p>
              <h2>My Addresses</h2>

              {!addressFormOpen && (
                <button
                  type="button"
                  className="gold-button"
                  onClick={() => {
                    setAddressForm(emptyAddress);
                    setEditingAddress(null);
                    setAddressFormOpen(true);
                    setMessage("");
                  }}
                >
                  <Plus size={16} /> ADD NEW ADDRESS
                </button>
              )}

              {addressLoading ? (
                <p>Loading addresses...</p>
              ) : (
                <>
                  {addresses.length === 0 && !addressFormOpen && (
                    <div style={{ padding: "35px 10px", textAlign: "center" }}>
                      <MapPin size={38} strokeWidth={1.2} />
                      <h3>No saved addresses</h3>
                      <p>Add an address for your YASRIN deliveries.</p>
                    </div>
                  )}

                  {addresses.map((address) => (
                    <div
                      key={address.id}
                      className="account-setting-section"
                      style={{ marginTop: "20px" }}
                    >
                      <h3>{address.customer_name}</h3>
                      <p>{address.phone}</p>
                      <p>{address.address_line1}</p>
                      {address.address_line2 && <p>{address.address_line2}</p>}
                      <p>
                        {address.city}, {address.district}
                      </p>
                      <p>
                        {address.state} - {address.postal_code}
                      </p>

                      <button
                        type="button"
                        onClick={() => editAddress(address)}
                      >
                        <Edit2 size={15} /> Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteAddress(address.id)}
                        style={{ marginLeft: "10px" }}
                      >
                        <Trash2 size={15} /> Delete
                      </button>
                    </div>
                  ))}
                </>
              )}

              {addressFormOpen && (
                <form
                  className="profile-form"
                  onSubmit={saveAddress}
                  style={{ marginTop: "25px" }}
                >
                  <h3>
                    {editingAddress ? "Edit Address" : "New Delivery Address"}
                  </h3>

                  <label>Full Name</label>
                  <input
                    required
                    value={addressForm.customer_name}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        customer_name: e.target.value
                      })
                    }
                    placeholder="Full name"
                  />

                  <label>Mobile Number</label>
                  <input
                    required
                    type="tel"
                    pattern="[0-9]{10}"
                    maxLength={10}
                    value={addressForm.phone}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        phone: e.target.value.replace(/\D/g, "")
                      })
                    }
                    placeholder="10-digit mobile number"
                  />

                  <label>Door Number and Street</label>
                  <input
                    required
                    value={addressForm.address_line1}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        address_line1: e.target.value
                      })
                    }
                    placeholder="House number, street"
                  />

                  <label>Area / Landmark</label>
                  <input
                    value={addressForm.address_line2}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        address_line2: e.target.value
                      })
                    }
                    placeholder="Area or landmark"
                  />

                  <label>City</label>
                  <input
                    required
                    value={addressForm.city}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        city: e.target.value
                      })
                    }
                    placeholder="City"
                  />

                  <label>District</label>
                  <input
                    value={addressForm.district}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        district: e.target.value
                      })
                    }
                    placeholder="District"
                  />

                  <label>State</label>
                  <input
                    required
                    value={addressForm.state}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        state: e.target.value
                      })
                    }
                  />

                  <label>PIN Code</label>
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={addressForm.postal_code}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        postal_code: e.target.value.replace(/\D/g, "")
                      })
                    }
                    placeholder="6-digit PIN code"
                  />

                  <button type="submit" disabled={loading}>
                    <Save size={16} />
                    {loading ? "SAVING..." : "SAVE ADDRESS"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAddressFormOpen(false);
                      setEditingAddress(null);
                    }}
                  >
                    CANCEL
                  </button>
                </form>
              )}
            </>
          )}

          {activeTab === "settings" && (
            <>
              <p className="profile-eyebrow">SECURITY & PREFERENCES</p>
              <h2>Account Settings</h2>
              <p>Manage your YASRIN account and security settings.</p>

              <div className="account-setting-section">
                <h3><Lock size={18} /> Password</h3>
                <p>Keep your account secure with a strong password.</p>
                <button type="button" onClick={changePassword} disabled={loading}>
                  Change Password
                </button>
              </div>

              <div className="account-setting-section">
                <h3><Mail size={18} /> Email Address</h3>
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
