# Vinayakpaints

PROJECT: VINAYAK PAINTS & HARDWARE

Build a premium, professional, fully functional and mobile-responsive website for my real physical retail shop.

BUSINESS INFORMATION:

Shop Name: Vinayak Paints & Hardware
Business Categories: Paint, Polish, Hardware and Sanitary
Owner: Nemi Chand Gupta

Address: Jaipur Road, Pratapgarh, Near New SBI Bank, Alwar, Rajasthan, India - 301027.

Google Maps:
https://maps.app.goo.gl/nnPiMrfKrZfgELKw6

Shop Contact: 9001455177
WhatsApp: 9001455177
Official Email: nemirawat@gmail.com

Opening Hours: 8:00 AM to 8:00 PM (editable).
Weekly Holidays: Every Amavasya and Purnima.

DESIGN REQUIREMENTS:

Create a premium retail brand identity using Navy Blue, Gold and White.
Use modern typography, attractive animations, professional product cards, smooth transitions and high-quality layouts.

Website language: Hinglish.
Create a professional text-based logo for Vinayak Paints & Hardware.

MAIN ENTRY PAGE – ROLE SELECTION:

Whenever someone opens the website, show a beautiful welcome screen with three large selectable cards:

1. CUSTOMER
2. PAINTER
3. OWNER

CUSTOMER ACCESS:

- No login or verification.
- Direct access to the public website.

PAINTER ACCESS:

- No login or verification.
- Direct access to the public website.

OWNER ACCESS:
Implement secure two-step authentication.

Step 1:

- Ask for registered mobile number.
- Send an actual OTP to the authorized owner's registered mobile number.
- Verify OTP through a secure authentication backend.

Step 2:

- Ask for registered email address.
- Send an actual OTP to the authorized owner's registered email.
- Verify the email OTP.

Only authorize the following owner identity:
Owner Name: Nemi Chand Gupta
Authorized Mobile: 9001455177
Authorized Email: nemirawat@gmail.com

Both credentials must match the authorized owner account.
If either credential is incorrect, deny access.

IMPORTANT SECURITY:

- Never hardcode OTPs.
- Never display OTPs in the frontend.
- Never expose authentication secrets.
- Perform verification on the backend.
- Use secure authentication sessions, rate limiting and protected admin routes.
- Use Supabase Auth and a suitable phone OTP provider if required.
- Do not allow public users to register as owners.

PUBLIC WEBSITE:

1. HOME PAGE

- Premium welcome banner.
- Shop introduction.
- Product categories.
- Featured products.
- Special offers.
- Why choose us?
- Visit our shop section.
- Contact and WhatsApp buttons.

2. PRODUCT CATALOGUE

Create four main categories:

- Paint
- Polish
- Hardware
- Sanitary

Allow the owner to create more categories and subcategories.

Each product should support:

- Product name
- Brand
- Product photographs
- Description
- Specifications
- Available variants
- Availability status

VERY IMPORTANT:
Do not display product prices anywhere on the public website.
Do not create price labels, discount prices or price placeholders.

Every product must have an ENQUIRE FOR PRICE button.

When clicked, open WhatsApp with a prefilled message containing the selected product name and brand.

WhatsApp number: 9001455177.

3. ABOUT US

- Shop history.
- Owner introduction.
- Business specialities.
- Customer service commitment.
- Shop photographs.

4. VISIT OUR SHOP
   Display the complete address, Google Maps location, directions button, contact number and business hours.

5. CONTACT US

- Call Now.
- WhatsApp Enquiry.
- Email.
- Contact form.
- Social media links.

Instagram and Facebook links will be added later.

6. ADMIN DASHBOARD

Create a separate private admin dashboard for the owner.

Features:

- Add new products.
- Upload multiple product photographs.
- Edit product information.
- Delete products.
- Manage brands and categories.
- Update product availability.
- Manage homepage banners.
- Manage special offers.
- Update shop information.
- Update opening hours and holidays.
- View customer enquiries.
- Manage website content.

The dashboard must work comfortably on Android mobile devices.

TECHNICAL REQUIREMENTS:

- Use React and a modern responsive UI.
- Use Supabase for database and secure authentication.
- Create persistent product and category storage.
- Protect all admin operations using server-side authorization.
- Public users must never access admin data or management functions.
- Do not expose product prices in public APIs.
- All navigation and buttons must work.
- Include SEO-friendly page titles and metadata.
- Optimize images and loading speed.
- Make the website easy to maintain.

FINAL INSTRUCTION:

Build the complete working website, not just a visual mockup.

Use the actual business information supplied above.
Do not invent business information.
Use placeholder images until actual shop photographs are uploaded.
Ensure that all features work on Android phones, tablets and desktop computers.

First complete the role selection screen, public website and secure owner authentication. Then implement the admin dashboard and product management system.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://vinayakpaints.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c60739e8-3b41-5c7d-a487-44a868a15379).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
