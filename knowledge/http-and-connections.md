---
title: HTTP and connections
area: SDE
status: verified
---
## Facts
- F1: The basic flow over TCP: open or reuse a connection, send a request, read the response, then close the connection or keep it for more requests. [source](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)
- F2: HTTP is stateless: there is no link between two requests on the same connection. Cookies allow stateful sessions on top of it. [source](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)
- F3: Under HTTP/1.0 defaults, each request opened its own TCP connection. HTTP/1.1 made persistent connections the default, which saves repeated handshakes. [source](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Connection_management_in_HTTP_1.x)
- F4: A method is idempotent when sending the same request several times is meant to have the same effect on the server as sending it once. [source](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent)
- F5: GET, HEAD, PUT and DELETE are idempotent. POST and PATCH are not guaranteed to be. [source](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent)
- F6: Status classes: 1xx informational, 2xx success, 3xx redirection, 4xx client error, 5xx server error. [source](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status)
- F7: An ETag labels a version of a response. Once it is stale, the client sends the label back, and an unchanged resource gets a 304 with no body. [source](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching)
- F8: The first HTTP, later called 0.9, had only GET, no headers and no status codes. Errors came back as an HTML page describing the problem. [source](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Evolution_of_HTTP)
## Common mistakes
- F9: Cache-Control: no-cache does not mean do not store. It allows storing but requires a check with the server before each reuse. no-store is the one that forbids storing. [source](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching)
- F10: 401 is named Unauthorized but means unauthenticated: the client must authenticate first. 403 means the client lacks access rights, so the server refuses. [source](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status)
- F11: Idempotent does not mean the same response. The first DELETE of an existing resource will likely return 200 and the next one 404. [source](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent)
- F12: Leaving out Cache-Control does not switch caching off. Under certain conditions caches may still store the response and estimate how long to reuse it. [source](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching)
## Interview angle
- F13: Asked which requests are safe to retry, start with idempotent methods. Then add that the spec does not force servers to follow the rule, so the endpoint has to be written that way. [source](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent)
- F14: Keep-alive has a price. Idle connections use server resources, and under heavy load closing them as soon as they are idle can perform better. [source](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Connection_management_in_HTTP_1.x)
