// En desarrollo, `npm start` redirige /api al backend.
// Si el backend corre en otro puerto: BACKEND_URL=http://localhost:8091 npm start
module.exports = {
  '/api': {
    target: process.env.BACKEND_URL || 'http://localhost:8090',
    secure: false,
  },
};
