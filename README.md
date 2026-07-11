# Skikri Hassane — Interactive Portfolio

An immersive, scroll-driven interactive portfolio website built with React, TypeScript, and Vite. Features a high-performance 3D scene scroll scrubber, particle simulations, dynamic layout transitions, and a live contact portal.

---

## 🚀 Key Features

*   **Cinematic Preloader & 3D Particle Globe**: A custom startup sequence featuring a real-time rendered 3D particle globe (Fibonacci sphere algorithm on Canvas) and animated greetings syncing to loading progress.
*   **Scroll-Driven Background Scrubber**: High-performance HTML5 Canvas animation that scrubs through 140+ dark/light theme 3D scene frames mapped seamlessly to page scroll height.
*   **Interactive Toolkit (Skills)**: Categorized technical skills section mapping expertise in AI/ML, deep learning, databases, frameworks, and developer tools.
*   **Professional Timeline & Projects**: Dynamic cards displaying internship accomplishments (at Lear Corporation, Capgemini, World Wise Solutions) and advanced machine learning projects.
*   **Live Contact Form**: AJAX-based note submission powered by **Web3Forms** edge endpoints, featuring local AbortController timeouts, disabled loading states, and custom glassmorphic success/failure toast notifications.

---

## 🛠️ Technology Stack

- **Framework**: React 19 + TypeScript
- **Bundler & Server**: Vite 8
- **Animation**: GSAP (GreenSock Animation Platform) + ScrollTrigger
- **Styles**: Custom Vanilla CSS (with responsive grid layouts, variables, and dark/light modes)
- **Email API**: Web3Forms (Edge JSON API)

---

## 💻 Local Development Setup

Follow these steps to run the portfolio locally on your machine:

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

### 2. Installation
Clone the repository and install the dependencies:
```bash
git clone https://github.com/SkikriHassane01/Skikri-Portfolio.git
cd Skikri-Portfolio
npm install
```

### 3. Start Development Server
Run the local Vite dev server:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser to view the site.

### 4. Build for Production
To build the compiled, optimized distribution assets:
```bash
npm run build
```
Vite will compile the code and copy files into the `/dist` directory.

---

## 📧 Configuring the Contact Form

The contact form is configured to run via **Web3Forms** (highly reliable serverless email delivery).

To change the email address that receives the contact submissions:
1. Go to [web3forms.com](https://web3forms.com/) and enter your email address to get a free Access Key.
2. Open `src/components/ContactFooter/ContactFooter.tsx`.
3. Update the `WEB3FORMS_ACCESS_KEY` constant with your new key:
   ```typescript
   const WEB3FORMS_ACCESS_KEY = 'YOUR_NEW_ACCESS_KEY_HERE';
   ```

*Note: If no access key is supplied, the form will fall back to sending submissions via FormSubmit.co.*
