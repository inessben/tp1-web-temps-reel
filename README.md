# TP1 - Web Temps Réel

### Lien du repo GitHub : https://github.com/inessben/tp1-web-temps-reel

### Pour lancer le projet : `docker compose up --build -d`


## Les exigences F1 à F10 ont été effectué

## F6
GET    /api/users                 liste des utilisateurs            200
GET    /api/users/:id             un utilisateur                    200, 400, 404
GET    /api/products              liste des produits et stocks      200
GET    /api/products/:id          un produit                        200, 400, 404
GET    /api/orders                commandes                         200, 400
GET    /api/orders/:id            une commande                      200, 400, 404
POST   /api/orders                cree une commande                 201, 400, 404, 409
PATCH  /api/orders/:id/status     avance d'un statut                200, 400, 404, 409
POST   /api/orders/:id/cancel     annule une commande               200, 400, 404, 409
GET    /api/events                SSE global (commandes + stock)
GET    /api/orders/:id/events     SSE d'une seule commande