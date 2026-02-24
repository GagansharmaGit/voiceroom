# OAuth2 Authorized Redirect URIs

## 🔐 Google OAuth2

### For Local Development:
```
http://localhost:3001/auth/google/callback
```

### For Production:
```
https://yourdomain.com/auth/google/callback
```

### Steps to Configure in Google Cloud Console:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project (or create a new one)
3. Navigate to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth Client ID**
5. Choose **Web application**
6. Add the following to **Authorized redirect URIs**:
   ```
   http://localhost:3001/auth/google/callback
   https://yourdomain.com/auth/google/callback
   ```
7. Add the following to **Authorized JavaScript origins**:
   ```
   http://localhost:3000
   http://localhost:3001
   https://yourdomain.com
   ```
8. Copy your **Client ID** and **Client Secret**
9. Add to `backend/.env`:
   ```bash
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   GOOGLE_CALLBACK_URL=http://localhost:3001/auth/google/callback
   ```

---

## 🐙 GitHub OAuth

### For Local Development:
```
http://localhost:3001/auth/github/callback
```

### For Production:
```
https://yourdomain.com/auth/github/callback
```

### Steps to Configure in GitHub:

1. Go to [GitHub Settings](https://github.com/settings/developers)
2. Click **New OAuth App**
3. Fill in the form:
   - **Application name**: Your app name
   - **Homepage URL**: `http://localhost:3000` (for dev) or `https://yourdomain.com`
   - **Authorization callback URL**: `http://localhost:3001/auth/github/callback` (for dev) or `https://yourdomain.com/auth/github/callback`
4. Copy your **Client ID** and generate a **Client Secret**
5. Add to `backend/.env`:
   ```bash
   GITHUB_CLIENT_ID=your-client-id
   GITHUB_CLIENT_SECRET=your-client-secret
   GITHUB_CALLBACK_URL=http://localhost:3001/auth/github/callback
   ```

---

## 🚀 Frontend Setup

Your frontend needs to have these environment variables in `.env.local`:

```bash
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

The login flow:
1. User clicks "Login with Google" or "Login with GitHub"
2. Frontend redirects to `/auth/google` or `/auth/github`
3. OAuth provider authenticates user
4. Provider redirects back to `{BACKEND_URL}/auth/google/callback` or `{BACKEND_URL}/auth/github/callback`
5. Backend verifies and creates JWT token
6. Backend redirects to frontend with `?token=jwt_token`
7. Frontend stores token in localStorage and redirects to dashboard

---

## ✅ Checklist

### Local Development:
- [ ] Google OAuth Client ID and Secret obtained
- [ ] GitHub OAuth Client ID and Secret obtained
- [ ] Added URIs to Google Cloud Console
- [ ] Added URIs to GitHub OAuth settings
- [ ] Updated `backend/.env` with credentials
- [ ] Updated frontend `.env.local` with Google Client ID
- [ ] Backend running on `http://localhost:3001`
- [ ] Frontend running on `http://localhost:3000`

### Production:
- [ ] Replace `localhost` URLs with your domain
- [ ] Get new OAuth credentials for production domain
- [ ] Update backend environment variables in deployment
- [ ] Update frontend environment variables in deployment
- [ ] Test OAuth flow with production URLs
- [ ] Enable HTTPS on your domain
- [ ] Update CORS settings in backend for production domain

---

## 🔒 Security Tips

1. **Never commit secrets**: Use environment variables only
2. **Use HTTPS in production**: OAuth requires secure connections
3. **Validate state parameter**: Backend handles this automatically
4. **Rotate secrets regularly**: Update credentials every 3-6 months
5. **Monitor OAuth activity**: Check provider dashboards for suspicious activity

---

## 🐛 Troubleshooting

### "Redirect URI mismatch" error:
- Verify the URI exactly matches in provider settings
- Check for trailing slashes
- Use full URL (http:// or https://)

### "Client ID not found" error:
- Verify credentials in `.env` file
- Restart backend server after updating .env
- Check environment variable names are correct

### "CORS error" when connecting:
- Verify `FRONTEND_URL` in backend `.env` matches your frontend URL
- Check CORS configuration in `server.ts`
- Clear browser cache and cookies

---

## 📚 Resources

- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)
- [GitHub OAuth Documentation](https://docs.github.com/en/developers/apps/building-oauth-apps)
- [OWASP OAuth Security Guide](https://owasp.org/www-project-oauth-security-workshop/)
