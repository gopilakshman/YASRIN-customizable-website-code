
import React, { useState, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  ShoppingBag,
  Heart,
  X,
  Plus,
  Minus,
  Menu
} from "lucide-react";

import "./styles.css";
import { supabase } from "./lib/supabase";
import Auth from "./Auth";
import Profile from "./Profile";
import OwnerDashboard from "./OwnerDashboard";

const OWNER_EMAIL = "gopikarate17@gmail.com";

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount || 0);

function App() {
  const [showAuth, setShowAuth] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showOwnerDashboard, setShowOwnerDashboard] = useState(false);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [category, setCategory] = useState("All");
  const [page, setPage] = useState("home");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");

  const [cart, setCart] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const [storeProducts, setStoreProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productError, setProductError] = useState("");

  // AUTHENTICATION
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setUser(data.session?.user ?? null);
        setAuthLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        setAuthLoading(false);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // LOAD PRODUCTS FROM SUPABASE
  async function loadStoreProducts() {
    setProductError("");

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (error) {
      setProductError(error.message);
      setStoreProducts([]);
    } else {
      setStoreProducts(
        (data || []).map((p) => ({
          id: p.id,
          name: p.name || "",
          category: p.category || "Accessories",
          price: Number(p.price) || 0,
          oldPrice: p.old_price ? Number(p.old_price) : null,
          description: p.description || "",
          tag: p.tag || "",
          image: p.image || ""
        }))
      );
    }

    setProductsLoading(false);
  }

  useEffect(() => {
    loadStoreProducts();

    const channel = supabase
      .channel("store-products-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products"
        },
        () => loadStoreProducts()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // LOAD CUSTOMER WISHLIST
  useEffect(() => {
    let active = true;

    async function loadWishlist() {
      if (!user?.id) {
        setWishlist([]);
        return;
      }

      const { data, error } = await supabase
        .from("wishlists")
        .select("product_id")
        .eq("user_id", user.id);

      if (!active) return;

      if (error) {
        console.error("Wishlist loading error:", error.message);
        setWishlist([]);
      } else {
        setWishlist((data || []).map((item) => item.product_id));
      }
    }

    if (!authLoading) loadWishlist();

    return () => {
      active = false;
    };
  }, [user?.id, authLoading]);

  // LOAD CUSTOMER CART
  useEffect(() => {
    let active = true;

    async function loadCart() {
      if (!user?.id || productsLoading) {
        if (!user?.id) setCart([]);
        return;
      }

      setCartLoading(true);

      const { data, error } = await supabase
        .from("cart_items")
        .select("product_id, quantity")
        .eq("user_id", user.id);

      if (!active) return;

      if (error) {
        console.error("Cart loading error:", error.message);
        alert("Unable to load your cart: " + error.message);
        setCart([]);
      } else {
        const savedCart = (data || [])
          .map((item) => {
            const product = storeProducts.find(
              (p) => p.id === item.product_id
            );

            return product
              ? { ...product, qty: item.quantity }
              : null;
          })
          .filter(Boolean);

        setCart(savedCart);
      }

      setCartLoading(false);
    }

    if (!authLoading) loadCart();

    return () => {
      active = false;
    };
  }, [user?.id, authLoading, productsLoading, storeProducts]);

  // DYNAMIC CATEGORIES
  const categories = useMemo(
    () => [...new Set(storeProducts.map((p) => p.category))],
    [storeProducts]
  );

  // CATEGORY IMAGES
  const categoryItems = useMemo(
    () =>
      categories.map((c) => ({
        name: c,
        image:
          storeProducts.find(
            (p) => p.category === c && p.image
          )?.image || ""
      })),
    [categories, storeProducts]
  );

  // FILTER AND SORT PRODUCTS
  const visible = useMemo(() => {
    let list = storeProducts.filter(
      (p) =>
        p.category === category &&
        p.name.toLowerCase().includes(search.toLowerCase())
    );

    if (sort === "low") {
      list.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
      list.sort((a, b) => b.price - a.price);
    }

    return list;
  }, [storeProducts, category, search, sort]);

  // NAVIGATION
  function goHome() {
    setPage("home");
    setCategory("All");
    setSearch("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openCategory(categoryName) {
    setCategory(categoryName);
    setSearch("");
    setPage("category");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ACCOUNT MENU
  const openAccountMenu = () => {
    if (authLoading) return;

    if (!user) {
      setShowAuth(true);
      return;
    }

    if (user.email?.toLowerCase() === OWNER_EMAIL) {
      setShowOwnerDashboard(true);
    } else {
      setShowProfile(true);
    }
  };

  // ADD PRODUCT TO CART
  async function addToCart(product) {
    if (authLoading) return;

    if (!user) {
      setShowAuth(true);
      alert("Please sign in to save products in your shopping bag.");
      return;
    }

    const existing = cart.find((item) => item.id === product.id);
    const newQuantity = existing ? existing.qty + 1 : 1;

    const { error } = await supabase
      .from("cart_items")
      .upsert(
        {
          user_id: user.id,
          product_id: product.id,
          quantity: newQuantity
        },
        { onConflict: "user_id,product_id" }
      );

    if (error) {
      alert("Unable to add product to cart: " + error.message);
      return;
    }

    setCart((old) => {
      const found = old.some((item) => item.id === product.id);

      return found
        ? old.map((item) =>
            item.id === product.id
              ? { ...item, qty: newQuantity }
              : item
          )
        : [...old, { ...product, qty: 1 }];
    });

    setCartOpen(true);
  }

  // CHANGE CART QUANTITY
  async function changeQty(id, delta) {
    if (!user) return;

    const item = cart.find((product) => product.id === id);
    if (!item) return;

    const newQuantity = item.qty + delta;

    if (newQuantity <= 0) {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", id);

      if (error) {
        alert("Unable to remove product: " + error.message);
        return;
      }

      setCart((old) => old.filter((product) => product.id !== id));
      return;
    }

    const { error } = await supabase
      .from("cart_items")
      .update({ quantity: newQuantity })
      .eq("user_id", user.id)
      .eq("product_id", id);

    if (error) {
      alert("Unable to update quantity: " + error.message);
      return;
    }

    setCart((old) =>
      old.map((product) =>
        product.id === id
          ? { ...product, qty: newQuantity }
          : product
      )
    );
  }

  // CART TOTAL
  const total = cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  const cartCount = cart.reduce(
    (sum, item) => sum + item.qty,
    0
  );

  // ADD OR REMOVE WISHLIST
  async function toggleWish(productId) {
    if (authLoading) return;

    if (!user) {
      setShowAuth(true);
      return;
    }

    const alreadySaved = wishlist.includes(productId);

    if (alreadySaved) {
      const { error } = await supabase
        .from("wishlists")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", productId);

      if (error) {
        alert("Unable to remove from wishlist: " + error.message);
        return;
      }

      setWishlist((old) => old.filter((id) => id !== productId));
    } else {
      const { error } = await supabase
        .from("wishlists")
        .insert({
          user_id: user.id,
          product_id: productId
        });

      if (error) {
        alert("Unable to save to wishlist: " + error.message);
        return;
      }

      setWishlist((old) => [...old, productId]);
    }
  }

  // REMOVE FROM PROFILE WISHLIST
  async function removeWishlistItem(productId) {
    if (!user) return;

    const { error } = await supabase
      .from("wishlists")
      .delete()
      .eq("user_id", user.id)
      .eq("product_id", productId);

    if (error) {
      alert("Unable to remove from wishlist: " + error.message);
      return;
    }

    setWishlist((old) => old.filter((id) => id !== productId));
  }

  const wishlistProducts = storeProducts.filter((product) =>
    wishlist.includes(product.id)
  );

  return (
    <div>
      {/* ANNOUNCEMENT */}
      <div className="announcement">
        A LITTLE LUXURY, DELIVERED WITH LOVE · SHIPPING ACROSS TAMIL NADU
      </div>

      {/* HEADER */}
      <header className="header">
        <button
          className="icon-btn mobile-menu"
          aria-label="Open account menu"
          onClick={openAccountMenu}
          disabled={authLoading}
        >
          <Menu />
        </button>

        <a className="logo" href="#" onClick={goHome}>
          <span>YASRIN</span>
          <small>ELEGANCE IN EVERY DETAIL</small>
        </a>

        <div className="search">
          <Search size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search necklaces, earrings..."
          />
        </div>

        <button
          className="icon-btn"
          onClick={() => setCartOpen(true)}
          aria-label="Open cart"
        >
          <ShoppingBag />
          <span className="cart-count">{cartCount}</span>
        </button>
      </header>

      {/* NAVIGATION */}
      <nav className="nav">
        <button
          className={page === "home" ? "active" : ""}
          onClick={goHome}
        >
          HOME
        </button>

        {categories.map((c) => (
          <button
            key={c}
            className={
              page === "category" && category === c ? "active" : ""
            }
            onClick={() => openCategory(c)}
          >
            {c}
          </button>
        ))}
      </nav>

      <main>
        {/* HOMEPAGE */}
        {page === "home" && (
          <>
            {/* HERO */}
            <section className="hero">
              <div className="hero-copy">
                <p className="eyebrow">THE YASRIN COLLECTION</p>

                <h1>
                  Elegance in
                  <br />
                  <em>Every Detail.</em>
                </h1>

                <p>
                  Jewellery that makes every moment feel special.
                  Discover timeless pieces with a modern touch.
                </p>

                <button
                  className="gold-button"
                  onClick={() =>
                    document.getElementById("shop")?.scrollIntoView({
                      behavior: "smooth"
                    })
                  }
                >
                  EXPLORE COLLECTION
                </button>
              </div>

              <div
                className="hero-image"
                role="img"
                aria-label="Elegant jewellery display"
              />
            </section>

            {/* SHOP BY CATEGORY */}
            <section id="shop" className="shop category-section">
              <div className="category-heading">
                <p className="eyebrow">EXPLORE YASRIN</p>
                <h2>Shop by Category</h2>
              </div>

              {productsLoading && (
                <p className="empty">Loading categories...</p>
              )}

              {productError && (
                <p className="empty">
                  Unable to load categories: {productError}
                </p>
              )}

              {!productsLoading && !productError && (
                <>
                  {categoryItems.length === 0 ? (
                    <p className="empty">
                      Categories will appear here soon.
                    </p>
                  ) : (
                    <div className="category-grid">
                      {categoryItems.map((item) => (
                        <button
                          className="category-card"
                          key={item.name}
                          onClick={() => openCategory(item.name)}
                        >
                          <div className="category-image">
                            {item.image && (
                              <img
                                src={item.image}
                                alt={item.name}
                                loading="lazy"
                              />
                            )}
                          </div>

                          <span>{item.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>

            {/* BRAND PROMISE */}
            <section className="brand-note">
              <p className="eyebrow">OUR PROMISE</p>
              <h2>Made to be remembered.</h2>
              <p>
                Thoughtful details. Everyday elegance.
                A little something that feels like you.
              </p>
            </section>
          </>
        )}

        {/* CATEGORY PAGE */}
        {page === "category" && (
          <section className="shop category-products-page">
            <div className="category-page-head">
              <button
                className="home-back-button"
                onClick={goHome}
              >
                ← HOME
              </button>

              <div>
                <p className="eyebrow">EXPLORE YASRIN</p>
                <h2>{category}</h2>
              </div>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort products"
              >
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </div>

            {productsLoading && (
              <p className="empty">Loading products...</p>
            )}

            {productError && (
              <p className="empty">
                Unable to load products: {productError}
              </p>
            )}

            {!productsLoading && !productError && (
              <>
                <div className="products">
                  {visible.map((p) => (
                    <article className="product" key={p.id}>
                      <div
                        className="product-photo"
                        onClick={() => setSelected(p)}
                      >
                        <img
                          src={p.image}
                          alt={p.name}
                          loading="lazy"
                        />

                        {p.tag && (
                          <span className="tag">{p.tag}</span>
                        )}

                        <button
                          className="wish"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWish(p.id);
                          }}
                          aria-label={
                            wishlist.includes(p.id)
                              ? "Remove from wishlist"
                              : "Add to wishlist"
                          }
                        >
                          <Heart
                            size={18}
                            fill={
                              wishlist.includes(p.id)
                                ? "#a77c35"
                                : "none"
                            }
                          />
                        </button>
                      </div>

                      <div className="product-info">
                        <p className="category">{p.category}</p>
                        <h3>{p.name}</h3>

                        <p className="price">
                          {money(p.price)}{" "}
                          {p.oldPrice && <del>{money(p.oldPrice)}</del>}
                        </p>

                        <button
                          className="add-button"
                          onClick={() => addToCart(p)}
                        >
                          ADD TO BAG
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                {visible.length === 0 && (
                  <p className="empty">
                    No products found in this category.
                  </p>
                )}
              </>
            )}
          </section>
        )}
      </main>

      {/* FOOTER */}
      <footer>
        <a className="footer-logo" href="#" onClick={goHome}>
          YASRIN
        </a>
        <p>Elegance in Every Detail.</p>
        <small>
          © {new Date().getFullYear()} YASRIN. All rights reserved.
        </small>
      </footer>

      {/* PRODUCT DETAILS */}
      {selected && (
        <div className="overlay" onClick={() => setSelected(null)}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              onClick={() => setSelected(null)}
            >
              <X />
            </button>

            <img src={selected.image} alt={selected.name} />

            <div>
              <p className="category">{selected.category}</p>
              <h2>{selected.name}</h2>
              <p className="price">{money(selected.price)}</p>
              <p>{selected.description}</p>

              <button
                className="gold-button"
                onClick={() => {
                  addToCart(selected);
                  setSelected(null);
                }}
              >
                ADD TO BAG
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CART DRAWER */}
      {cartOpen && (
        <div
          className="overlay drawer-overlay"
          onClick={() => setCartOpen(false)}
        >
          <aside
            className="drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-head">
              <h2>Your bag</h2>
              <button
                className="icon-btn"
                onClick={() => setCartOpen(false)}
              >
                <X />
              </button>
            </div>

            {cartLoading ? (
              <p>Loading your bag...</p>
            ) : cart.length === 0 ? (
              <p>Your bag is empty.</p>
            ) : (
              cart.map((item) => (
                <div className="cart-row" key={item.id}>
                  <img src={item.image} alt={item.name} />

                  <div className="cart-details">
                    <b>{item.name}</b>
                    <p>{money(item.price)}</p>

                    <div className="qty">
                      <button
                        onClick={() => changeQty(item.id, -1)}
                      >
                        <Minus size={14} />
                      </button>

                      <span>{item.qty}</span>

                      <button
                        onClick={() => changeQty(item.id, 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}

            <div className="cart-total">
              <span>Subtotal</span>
              <b>{money(total)}</b>
            </div>

            <p className="checkout-note">
              Checkout and online payment will be connected in the next stage.
            </p>
          </aside>
        </div>
      )}

      {/* AUTHENTICATION */}
      {showAuth && (
        <Auth onClose={() => setShowAuth(false)} />
      )}

      {/* CUSTOMER PROFILE */}
      {showProfile && user && (
        <Profile
          user={user}
          onClose={() => setShowProfile(false)}
          wishlistProducts={wishlistProducts}
          onRemoveWishlist={removeWishlistItem}
        />
      )}

      {/* OWNER DASHBOARD */}
      {showOwnerDashboard &&
        user?.email?.toLowerCase() === OWNER_EMAIL && (
          <OwnerDashboard
            user={user}
            onClose={() => setShowOwnerDashboard(false)}
          />
        )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
