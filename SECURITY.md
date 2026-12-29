# Security

Besa7a stores health data, so please report problems privately, not in a public issue: write through
[oussama.hichou.me](https://oussama.hichou.me/#contact) with what you found and how to repeat it.
Fixes go to the latest version on `main`.

What protects people's data:

- Health apps are read on the phone. Only one total per day is sent, and access is read-only.
- Session tokens live in the phone's keychain (in a browser: local storage) and are stored hashed on
  the server. Passwords are hashed with scrypt. Sign-in attempts are limited.
- A key for another app can only add daily numbers. It cannot read anything, and a new one replaces it.
- The admin panel has sessions of its own, which end after 12 hours and do not open anyone's plan, not even the admin's.
  It shows totals, hides groups of fewer than five people, and keeps a log of every change for a year.
- Every query of the app names the account it is for. Deleting an account deletes all its rows at once.
