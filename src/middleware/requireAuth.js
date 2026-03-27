// Verifica que el usuario tenga sesión activa antes de continuar
function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({
      error: "No autenticado. Visitá /google/auth primero.",
    });
  }
  next();
}

module.exports = requireAuth;