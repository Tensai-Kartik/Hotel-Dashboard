<div align="center">
  <h1>🏨 Sawant Palace Admin Dashboard</h1>
  <p>
    <strong>A comprehensive, modern hotel administration dashboard built with Next.js, TypeScript, and Supabase.</strong>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js" alt="Next.js" />
    <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  </p>
</div>

---

## 📖 Table of Contents
- [✨ Features](#-features)
- [🛠️ Tech Stack](#️-tech-stack)
- [📋 Prerequisites](#-prerequisites)
- [🚀 Setup Instructions](#-setup-instructions)
- [📁 Project Structure](#-project-structure)
- [📚 Key Features Documentation](#-key-features-documentation)
- [🔧 Troubleshooting](#-troubleshooting)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [📞 Support](#-support)

---

## ✨ Features

- 🏨 **Complete Hotel Management**: Dashboard, guests, staff, rooms, bookings, and more
- 📊 **Analytics & Reports**: Revenue tracking, occupancy rates, booking trends
- 🔔 **Real-time Notifications**: Supabase Realtime for instant updates
- 📧 **Email & SMS**: Automated notifications via Resend and Twilio
- 🔐 **Secure Authentication**: Google OAuth with role-based access control
- 🎨 **Modern UI**: Built with shadcn/ui, Tailwind CSS, and Recharts

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth (Google OAuth)
- **Charts**: Recharts
- **Email**: Resend
- **SMS**: Twilio

## 📋 Prerequisites

- Node.js 18+ and npm/yarn
- Supabase account and project
- Resend account (optional, for email)
- Twilio account (optional, for SMS)

## 🚀 Setup Instructions

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd hotel
npm install
```

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Email Configuration (Resend) - Optional
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=Sawant Palace <noreply@sawantpalace.com>

# SMS Configuration (Twilio) - Optional
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_FROM_NUMBER=your_twilio_phone_number
```

### 3. Supabase Setup

#### 3.1 Create Tables

Run the SQL schema provided in [supabase-schema.sql](./supabase-schema.sql) in your Supabase SQL Editor.

**Important Notes:**
- For guest deletion to work properly, delete in this order: payments → bookings → guest
- Booking requests from website have `status = 'pending'` and `source = 'website'`
- Only guests with accepted bookings (confirmed, checked_in, checked_out) appear on guests page
- Website bookings are deleted when declined if the guest has no other accepted bookings

#### 3.2 Enable Google OAuth

1. Go to Supabase Dashboard > Authentication > Providers
2. Enable Google provider
3. Add your Google OAuth credentials (Client ID and Client Secret)
4. Add redirect URL: `https://your-project-url.supabase.co/auth/v1/callback`

#### 3.3 Enable Realtime

1. Go to Database > Replication
2. Enable replication for tables: `bookings`, `notifications`, `service_requests`


### 4. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:3000` and sign in with Google.

## 📁 Project Structure

```
/
├── app/                    # Next.js app directory
│   ├── auth/              # Auth routes
│   ├── dashboard/         # Dashboard pages
│   ├── guests/            # Guest management
│   ├── staff/             # Staff management
│   ├── rooms/             # Room management
│   ├── reception/         # Front desk
│   ├── service-requests/  # Service requests
│   ├── reports/           # Reports & analytics
│   ├── reviews/           # Reviews management
│   ├── rates/             # Rates management
│   └── settings/          # Settings
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   ├── layout/           # Layout components
│   └── dashboard/        # Dashboard components
├── lib/                  # Utilities and helpers
│   ├── supabase/         # Supabase clients
│   ├── sheets.ts         # Google Sheets integration
│   ├── email.ts          # Email utilities
│   └── sms.ts            # SMS utilities
├── types/                # TypeScript types
└── hooks/                # React hooks
```

## 📚 Key Features Documentation

### Booking Management

- **Manual Bookings**: Create bookings directly from the dashboard
- **Website Bookings**: Accept or decline booking requests from website
- **Room Assignment**: Assign rooms to confirmed bookings with room status filtering
- **Booking Status**: Track pending, confirmed, checked-in, checked-out, rejected, cancelled
- **Email & SMS**: Automated notifications via Resend and Twilio on status changes

### Guest Management

- **Add Guests**: Manually add guest records with full details
- **Guest Listing**: View all guests with booking history and spending
- **Filtering**: Filter guests by room type and search by name, email, phone
- **Guest Deletion**: Delete guests with automatic cleanup of associated bookings and payments
- **Amount Spent**: Automatically calculated from all bookings (pending, confirmed, checked-in, checked-out)

### Room Management

- **Room Status**: Track available, occupied, maintenance, dirty
- **Room Assignment**: Assign rooms to bookings with status awareness
- **Real-time Updates**: Live status updates using Supabase Realtime

### Notifications

- **Real-time Updates**: Supabase Realtime for instant notifications
- **Booking Requests**: Accept/decline booking requests directly from notification bell
- **Email Notifications**: Professional emails via Resend API (optional)
- **SMS Notifications**: SMS alerts via Twilio (optional)
- **Global Bell**: Notification bell in navbar with unread count

### Hotel Branding

- **Custom Logo**: Upload hotel logo via Settings page
- **Hotel Name**: Customize hotel name displayed in sidebar
- **Storage**: Logo stored in Supabase Storage bucket `hotel-logo`
- **Cache**: Branding cached locally for fast loading

### Error Handling

All async operations are wrapped in try-catch blocks with detailed logging:
- Error context and function name
- Original error details
- Safe fallbacks for missing credentials

## 🔧 Troubleshooting

### Email/SMS not sending

- Check environment variables are set
- Verify API keys are correct
- Check console logs for specific errors
- Services gracefully handle missing credentials

### Authentication issues

- Verify Google OAuth is configured in Supabase
- Check redirect URLs are correct
- Ensure user email is in `allowed_users` table

## 🤝 Contributing

This is a private project. For issues or feature requests, contact the development team.

## 📄 License

Proprietary - All rights reserved

## 📞 Support

For support, email [tensai.kartik@gmail.com](mailto:tensai.kartik@gmail.com)

---
<div align='center'>
  <p>Made with ❤️ for Sawant Palace</p>
</div>
