# YASRIN customizable storefront

## Run the website
1. Install Node.js (LTS) from https://nodejs.org/
2. Extract this ZIP.
3. Open the extracted `yasrin-customizable-store` folder in VS Code.
4. Open Terminal in VS Code and run:
   ```bash
   npm install
   npm run dev
   ```
5. Open the local address shown in the terminal (usually http://localhost:5173).

## Change product prices and photos
Open `src/products.js`. Each product has:
- `name`: product name
- `price`: selling price in rupees (example: `799`)
- `oldPrice`: optional crossed-out original price
- `image`: photo path or image URL

Example:
```js
{
  id: 5,
  name: "Rose Gold Earrings",
  category: "Earrings",
  price: 549,
  oldPrice: 699,
  image: "/products/rose-gold-earrings.jpg",
  description: "Lightweight earrings for everyday wear.",
  tag: "New"
}
```

To use your own product photo:
1. Create a folder named `public` in the project root if it does not exist.
2. Inside it create `products`.
3. Copy your photo there, e.g. `rose-gold-earrings.jpg`.
4. Set the product's image to `/products/rose-gold-earrings.jpg`.
5. Save the file. Vite refreshes the page automatically.

Use JPG, PNG or WebP. Keep image filenames simple, with no spaces. Use your own product photos or photos you have permission to use.

## Add another product
Copy one product object in `src/products.js`, paste it after the last product, give it a new unique `id`, and update its name, category, price, image, description and tag. Add a comma between objects.

## Important
This is a front-end demo. Cart contents are temporary and disappear on refresh. It does not yet have secure checkout, payment gateway, order database, customer accounts, stock management, shipping integration or admin dashboard. Do not take real customer payments or orders through this demo until those features are built and tested.
