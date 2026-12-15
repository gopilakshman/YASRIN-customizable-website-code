
import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Package,
  Plus,
  Pencil,
  Trash2,
  X,
  LogOut,
  ImagePlus,
  RefreshCw,
} from "lucide-react";
import { supabase } from "./lib/supabase";

const OWNER_EMAIL = "gopikarate17@gmail.com";

const emptyProduct = {
  name: "",
  category: "Necklaces",
  price: "",
  old_price: "",
  description: "",
  tag: "",
  image: "",
  active: true,
};

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

export default function OwnerDashboard({ user, onClose }) {
  const [section, setSection] = useState("Dashboard");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [form, setForm] = useState(emptyProduct);

  const isOwner =
    user?.email?.toLowerCase() === OWNER_EMAIL;

  // OWNER LOGOUT
  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setMessage("");

    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage("Logout failed: " + error.message);
      setLoggingOut(false);
      return;
    }

    onClose();
  }

  async function loadProducts() {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setProducts(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    if (isOwner) loadProducts();
  }, [isOwner]);

  function startAdd() {
    setEditingId(null);
    setForm(emptyProduct);
    setPhoto(null);
    setMessage("");
    setShowForm(true);
    setSection("Products");
  }

  function startEdit(product) {
    setEditingId(product.id);
    setForm({
      name: product.name || "",
      category: product.category || "Necklaces",
      price: product.price ?? "",
      old_price: product.old_price ?? "",
      description: product.description || "",
      tag: product.tag || "",
      image: product.image || "",
      active: product.active ?? true,
    });
    setPhoto(null);
    setMessage("");
    setShowForm(true);
    setSection("Products");
  }

  async function saveProduct(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      let imageUrl = form.image;

      if (photo) {
        const extension =
          photo.name.split(".").pop()?.toLowerCase() || "jpg";

        const fileName =
          `${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(fileName, photo, {
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from("product-images")
          .getPublicUrl(fileName);

        imageUrl = data.publicUrl;
      }

      const productData = {
        name: form.name.trim(),
        category: form.category,
        price: Number(form.price),
        old_price: form.old_price === ""
          ? null
          : Number(form.old_price),
        description: form.description.trim(),
        tag: form.tag.trim(),
        image: imageUrl,
        active: form.active,
      };

      if (!productData.name || !productData.image) {
        throw new Error("Please enter a product name and upload a photo.");
      }

      if (productData.price <= 0) {
        throw new Error("Please enter a valid product price.");
      }

      if (
        productData.old_price !== null &&
        productData.old_price <= productData.price
      ) {
        throw new Error("Old price must be higher than the selling price.");
      }

      let result;

      if (editingId) {
        result = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId);
      } else {
        result = await supabase
          .from("products")
          .insert(productData);
      }

      if (result.error) throw result.error;

      setMessage("Product saved successfully.");
      setShowForm(false);
      setForm(emptyProduct);
      setEditingId(null);
      setPhoto(null);

      await loadProducts();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Product deleted successfully.");
      await loadProducts();
    }
  }

  if (!isOwner) {
    return (
      <div className="owner-denied">
        <h2>Access Denied</h2>
        <p>You are not authorised to access this dashboard.</p>
        <button onClick={onClose}>Go Back</button>
      </div>
    );
  }

  return (
    <div className="owner-overlay">
      <div className="owner-dashboard">

        <aside className="owner-sidebar">
          <div className="owner-brand">
            YASRIN
            <small>OWNER STUDIO</small>
          </div>

          <p className="owner-label">MANAGEMENT</p>

          <button
            className={section === "Dashboard" ? "owner-nav active" : "owner-nav"}
            onClick={() => {
              setSection("Dashboard");
              setShowForm(false);
            }}
          >
            <LayoutDashboard size={18} />
            Dashboard
          </button>

          <button
            className={section === "Products" ? "owner-nav active" : "owner-nav"}
            onClick={() => {
              setSection("Products");
              setShowForm(false);
            }}
          >
            <Package size={18} />
            Products
          </button>

          <button className="owner-nav" onClick={startAdd}>
            <Plus size={18} />
            Add Product
          </button>

          <div className="owner-sidebar-bottom">
            <p>{user.email}</p>

            <button
              className="owner-nav"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut size={18} />
              {loggingOut ? "Logging Out..." : "Log Out"}
            </button>
          </div>
        </aside>

        <main className="owner-main">
          <header className="owner-header">
            <div>
              <p className="owner-label">YASRIN MANAGEMENT</p>
              <h1>{showForm ? "Product Editor" : section}</h1>
            </div>

            <button
              className="owner-close"
              onClick={onClose}
              aria-label="Close dashboard"
            >
              <X />
            </button>
          </header>

          {message && (
            <div className="owner-message">{message}</div>
          )}

          {section === "Dashboard" && !showForm && (
            <>
              <div className="owner-welcome">
                <p>WELCOME BACK</p>
                <h2>Manage your store with elegance.</h2>
                <span>Your YASRIN Owner Dashboard</span>
              </div>

              <div className="owner-stats">
                <div className="owner-stat">
                  <span>Total Products</span>
                  <strong>{products.length}</strong>
                </div>

                <div className="owner-stat">
                  <span>Available Products</span>
                  <strong>
                    {products.filter((p) => p.active).length}
                  </strong>
                </div>

                <div className="owner-stat">
                  <span>Categories</span>
                  <strong>
                    {new Set(products.map((p) => p.category)).size}
                  </strong>
                </div>
              </div>

              <div className="owner-section-head">
                <div>
                  <p className="owner-label">STORE INVENTORY</p>
                  <h2>Recent Products</h2>
                </div>

                <button
                  className="owner-primary"
                  onClick={startAdd}
                >
                  <Plus size={17} /> Add Product
                </button>
              </div>

              <ProductList
                products={products.slice(0, 5)}
                loading={loading}
                onEdit={startEdit}
                onDelete={deleteProduct}
              />
            </>
          )}

          {section === "Products" && !showForm && (
            <>
              <div className="owner-section-head">
                <div>
                  <p className="owner-label">INVENTORY MANAGEMENT</p>
                  <h2>All Products</h2>
                </div>

                <div className="owner-actions">
                  <button
                    className="owner-secondary"
                    onClick={loadProducts}
                  >
                    <RefreshCw size={16} /> Refresh
                  </button>

                  <button
                    className="owner-primary"
                    onClick={startAdd}
                  >
                    <Plus size={17} /> Add Product
                  </button>
                </div>
              </div>

              <ProductList
                products={products}
                loading={loading}
                onEdit={startEdit}
                onDelete={deleteProduct}
              />
            </>
          )}

          {showForm && (
            <form className="owner-form" onSubmit={saveProduct}>
              <div className="owner-section-head">
                <div>
                  <p className="owner-label">PRODUCT DETAILS</p>
                  <h2>{editingId ? "Edit Product" : "New Product"}</h2>
                </div>
              </div>

              <label>Product Name</label>
              <input
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Enter product name"
                required
              />

              <label>Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value })
                }
              >
                <option>Necklaces</option>
                <option>Earrings</option>
                <option>Bracelets</option>
                <option>Rings</option>
                <option>Accessories</option>
              </select>

              <div className="owner-form-grid">
                <div>
                  <label>Selling Price (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    required
                  />
                </div>

                <div>
                  <label>Original Price (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.old_price}
                    onChange={(e) =>
                      setForm({ ...form, old_price: e.target.value })
                    }
                  />
                </div>
              </div>

              <label>Description</label>
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe your product"
                rows="4"
              />

              <label>Product Tag</label>
              <input
                value={form.tag}
                onChange={(e) =>
                  setForm({ ...form, tag: e.target.value })
                }
                placeholder="Example: Bestseller, New, Featured"
              />

              <label>Product Photo</label>
              <div className="owner-upload">
                <ImagePlus size={25} />
                <span>Choose a product photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setPhoto(e.target.files?.[0] || null)
                  }
                />
              </div>

              {photo && <p>{photo.name}</p>}

              {!photo && form.image && (
                <img
                  className="owner-preview"
                  src={form.image}
                  alt="Current product"
                />
              )}

              <label className="owner-availability">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) =>
                    setForm({ ...form, active: e.target.checked })
                  }
                />
                Product available in store
              </label>

              <div className="owner-form-actions">
                <button
                  type="button"
                  className="owner-secondary"
                  onClick={() => {
                    setShowForm(false);
                    setMessage("");
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="owner-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}

function ProductList({ products, loading, onEdit, onDelete }) {
  if (loading) return <p>Loading products...</p>;

  if (!products.length) {
    return <p className="owner-empty">No products added yet.</p>;
  }

  return (
    <div className="owner-product-list">
      {products.map((product) => (
        <div className="owner-product-row" key={product.id}>
          <img src={product.image} alt={product.name} />

          <div className="owner-product-details">
            <strong>{product.name}</strong>
            <span>{product.category}</span>
            <b>{money(product.price)}</b>
          </div>

          <span className={product.active ? "owner-status available" : "owner-status unavailable"}>
            {product.active ? "Available" : "Unavailable"}
          </span>

          <button
            className="owner-icon-button"
            onClick={() => onEdit(product)}
            title="Edit product"
          >
            <Pencil size={17} />
          </button>

          <button
            className="owner-icon-button delete"
            onClick={() => onDelete(product.id)}
            title="Delete product"
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}
    </div>
  );
}
