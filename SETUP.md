# Setup Guide - Kasir Sembako

## Step 1: Setup Supabase Database

### 1.1 Create Supabase Account
1. Go to https://supabase.com
2. Click "Start your project" or "Sign In"
3. Sign up with GitHub, Google, or email

### 1.2 Create New Project
1. Click "New Project"
2. Fill in:
   - **Name**: kasir-sembako (or your preferred name)
   - **Database Password**: Choose a strong password (save this!)
   - **Region**: Choose closest to your location
3. Click "Create new project"
4. Wait 2-3 minutes for setup to complete

### 1.3 Run Database Schema
1. In your Supabase project dashboard, click on **SQL Editor** (left sidebar)
2. Click **New Query**
3. Copy all content from `supabase_schema.sql` file
4. Paste into the SQL Editor
5. Click **Run** (or press Ctrl+Enter)
6. You should see "Success. No rows returned"

### 1.4 Get API Credentials
1. Go to **Settings** (gear icon in left sidebar)
2. Click on **API**
3. Copy these two values:
   - **Project URL** (e.g., `https://xxxxxxxxxxxxx.supabase.co`)
   - **anon/public key** (a long string starting with `eyJ...`)

## Step 2: Configure Environment Variables

### 2.1 Create .env File
1. In the project folder `D:\project\kasir1`, create a new file named `.env` (no extension)
2. Add the following content:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

3. Replace the values with your actual Supabase credentials
4. Save the file

## Step 3: Install and Run

### 3.1 Install Dependencies
```bash
npm install
```

### 3.2 Start Development Server
```bash
npm run dev
```

### 3.3 Open Application
- The app will automatically open in your browser at http://localhost:3000
- Or manually open http://localhost:3000 in your browser

## Step 4: Create Your First Account

### 4.1 Sign Up
1. On the login page, click **Sign Up**
2. Enter your email and password
3. Click **Sign Up**
4. **Note**: By default, Supabase requires email confirmation. Check your email for the confirmation link.

### 4.2 Disable Email Confirmation (Optional - for testing only)
If you want to skip email confirmation for testing:
1. In Supabase Dashboard, go to **Authentication** > **Providers**
2. Click on **Email**
3. Disable "Confirm email"
4. Click **Save**

⚠️ **Warning**: Only disable email confirmation for development/testing. Enable it for production!

## Step 5: Start Using the App

### 5.1 Add Suppliers First
1. Click on **Supplier** menu
2. Click **Tambah Supplier**
3. Add your supplier information
4. Save

### 5.2 Add Products
1. Click on **Produk** menu
2. Click **Tambah Produk**
3. Fill in product details:
   - Name, barcode (use scanner or type manually)
   - Category (e.g., Sembako, Snack, Minuman)
   - Unit (pcs, kg, liter, etc.)
   - Buy price and sell price
   - Wholesale price (optional)
   - Stock quantity
   - Select supplier
4. Save

### 5.3 Make a Transaction (POS)
1. Click on **POS / Kasir**
2. Scan barcode or search for products
3. Products will appear in the cart
4. Adjust quantities as needed
5. Click **Checkout**
6. Select payment method and enter amount
7. Transaction complete!

## Troubleshooting

### App won't start
- Make sure all dependencies are installed: `npm install`
- Check if port 3000 is available
- Try: `npm run dev -- --port 3001`

### Can't connect to Supabase
- Verify your `.env` file exists and has correct values
- Check if your Supabase project is active
- Make sure you've run the SQL schema

### Login not working
- Check if you confirmed your email (if enabled)
- Try signing up again
- Check browser console for errors (F12)

### Products not showing
- Make sure you've added products via the Products page
- Check Supabase table to verify data exists

## Build for Production

When ready to deploy:

```bash
npm run build
```

The optimized files will be in the `dist/` folder.

## Deploy Options

### Option 1: Vercel (Recommended - Free)
1. Push code to GitHub
2. Go to https://vercel.com
3. Import your repository
4. Add environment variables
5. Deploy!

### Option 2: Netlify (Free)
1. Push code to GitHub
2. Go to https://netlify.com
3. Connect your repository
4. Add environment variables
5. Deploy!

### Option 3: Self-hosted
1. Build: `npm run build`
2. Upload `dist/` folder to your web server
3. Configure server to serve index.html for all routes

## Next Steps

- [ ] Add your product catalog with barcodes
- [ ] Set up supplier information
- [ ] Customize shop name and address in receipt
- [ ] Train your cashiers on using the POS system
- [ ] Set up barcode scanner (USB scanners work plug-and-play)
- [ ] Configure thermal printer for receipt printing

---

Need help? Check the main README.md for more details!
