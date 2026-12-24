---
title: SQL injection and access control
area: SDE
status: verified
---
## Facts
- F1: SQL injection happens when untrusted input ends up as part of a query's SQL syntax and changes what the query does. [source](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- F2: The main defense is a parameterized query: the SQL structure is defined first and the values are bound separately. [source](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- F3: Binding works because a bound value cannot change the query's SQL syntax. It does not decide whether the caller may access the matching record. [source](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- F4: Parameters cannot stand in for table names, column names or sort direction. Map the user's choice to a fixed list your code owns and reject anything else. [source](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- F5: Least privilege limits the damage: give the app's database account only the rights it needs, never admin rights. [source](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- F6: Authentication checks who you are. Authorization decides what you may do. Being logged in does not mean every action is allowed. [source](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- F7: An insecure direct object reference (IDOR) appears when changing an identifier in a request reaches someone else's object because the object-level authorization check is missing. [source](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html)
- F8: Broken Access Control is ranked first in the OWASP Top 10:2025. [source](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
## Common mistakes
- F9: A prepared statement does not help if untrusted input was already concatenated into the SQL text before it was prepared. [source](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- F10: Stored procedures are not automatically safe. One that builds SQL inside by concatenating values can still be injected, even if its own arguments were bound. [source](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- F11: Random IDs such as UUIDs are not access control. They make guessing much harder, but if someone obtains the URL of an object they may not access, the app must still block them. [source](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html)
- F12: Hiding a button is not security. Client-side checks can improve the experience but are easy to bypass, so the server must decide. [source](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
## Interview angle
- F13: To stop IDOR, scope the lookup to the current user, for example by finding the record by both its ID and its owner. Take the user from the session. [source](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html)
- F14: Say deny by default and check on every request, ideally in one central place. A single missed check can expose a resource. [source](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
