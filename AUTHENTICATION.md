# Authentication setup

The app uses MongoDB-backed `doctor` and `receptionist` accounts. Configure
these variables in the ignored `.env.local` file before running the app:

```env
AUTH_SECRET=<random secret, at least 32 characters>
DOCTOR_USERNAME=doctor
DOCTOR_PASSWORD=<unique password, at least 12 characters>
RECEPTIONIST_USERNAME=receptionist
RECEPTIONIST_PASSWORD=<unique password, at least 12 characters>
```

The login route creates the two initial users if the users collection is empty.
Passwords are stored as salted scrypt hashes. Use unique strong passwords in
production. The doctor can manage receptionist usernames, display names,
passwords, and account removal from the Receptionists sidebar page.

The doctor has access to the full dashboard. Receptionists are restricted to
the front-desk dashboard, patients, and scheduled visits. API handlers enforce
the same roles as the route guard. The WhatsApp webhook remains public for its
provider callback.
