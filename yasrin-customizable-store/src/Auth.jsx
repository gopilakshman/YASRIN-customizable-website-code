
import React, { useState } from "react";
import { supabase } from "./lib/supabase";

export default function Auth({ onClose }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        setMessage("Welcome back to YASRIN!");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        setMessage("Please check your email to verify your account.");
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-overlay">
      <div className="auth-card">
        <button className="auth-close" onClick={onClose}>×</button>
        <h2>YASRIN</h2>
        <p>Elegance in Every Detail.</p>

        <h3>{isLogin ? "Welcome Back" : "Create Your Account"}</h3>

        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password (minimum 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
          </button>
        </form>

        {message && <p>{message}</p>}

        <p>
          {isLogin ? "New to YASRIN?" : "Already have an account?"}
          <button
            type="button"
            onClick={() => {
              console.log("Create Account clicked");  
              setIsLogin(!isLogin);
              setMessage("");
            }}
          >
            {isLogin ? " Create Account" : " Sign In"}
          </button>
        </p>
      </div>
    </div>
  );
}
