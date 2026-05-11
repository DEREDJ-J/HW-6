const fastify = require('fastify')({ logger: false });

// --- In-memory Data ---
let categories = [
    { id: 1, name: 'Electronics', description: 'Gadgets and devices' },
    { id: 2, name: 'Books', description: 'Paper and digital books' }
];

let products = [
    {
        id: 1,
        name: 'Smartphone',
        price: 500,
        categoryId: 1,
        inStock: true,
        createdAt: new Date().toISOString()
    }
];

let users = [
    {
        id: 1,
        name: 'Admin User',
        email: 'admin@example.com',
        role: 'admin',
        createdAt: new Date().toISOString()
    }
];

let nextIds = { categories: 3, products: 2, users: 2 };

// --- Schemas ---

const categoryBodySchema = {
    type: 'object',
    required: ['name'],
    properties: {
        name: { type: 'string', minLength: 1, maxLength: 50 },
        description: { type: 'string', maxLength: 300 }
    }
};

const productBodySchema = {
    type: 'object',
    required: ['name', 'price', 'categoryId'],
    properties: {
        name: { type: 'string', minLength: 1, maxLength: 200 },
        price: { type: 'number', minimum: 0.01 },
        categoryId: { type: 'integer', minimum: 1 },
        inStock: { type: 'boolean' }
    }
};

const userBodySchema = {
    type: 'object',
    required: ['name', 'email'],
    properties: {
        name: { type: 'string', minLength: 1, maxLength: 100 },
        email: { type: 'string', minLength: 5 },
        role: { type: 'string', enum: ['customer', 'admin'] }
    }
};

// --- Category Routes ---

fastify.get('/api/categories', async () => categories);

fastify.get('/api/categories/:id', async (request, reply) => {
    const category = categories.find(c => c.id === parseInt(request.params.id));
    if (!category) return reply.status(404).send({ error: 'Category not found' });
    return category;
});

fastify.post('/api/categories', { schema: { body: categoryBodySchema } }, async (request, reply) => {
    const category = { id: nextIds.categories++, ...request.body };
    categories.push(category);
    return reply.status(201).send(category);
});

fastify.put('/api/categories/:id', { schema: { body: categoryBodySchema } }, async (request, reply) => {
    const index = categories.findIndex(c => c.id === parseInt(request.params.id));
    if (index === -1) return reply.status(404).send({ error: 'Category not found' });
    categories[index] = { ...categories[index], ...request.body };
    return categories[index];
});

fastify.delete('/api/categories/:id', async (request, reply) => {
    const id = parseInt(request.params.id);
    const hasProducts = products.some(p => p.categoryId === id);
    if (hasProducts) return reply.status(400).send({ error: 'Category has products' });

    const index = categories.findIndex(c => c.id === id);
    if (index === -1) return reply.status(404).send({ error: 'Category not found' });

    categories.splice(index, 1);
    return reply.status(204).send();
});

// --- Product Routes ---

fastify.get('/api/products', async (request) => {
    let result = [...products];
    const { categoryId, inStock } = request.query;
    if (categoryId) result = result.filter(p => p.categoryId === parseInt(categoryId));
    if (inStock !== undefined) result = result.filter(p => p.inStock === (inStock === 'true'));
    return result;
});

fastify.get('/api/products/:id', async (request, reply) => {
    const product = products.find(p => p.id === parseInt(request.params.id));
    if (!product) return reply.status(404).send({ error: 'Product not found' });
    return product;
});

fastify.post('/api/products', { schema: { body: productBodySchema } }, async (request, reply) => {
    const { categoryId } = request.body;
    if (!categories.some(c => c.id === categoryId)) {
        return reply.status(400).send({ error: 'Category not found' });
    }
    const product = {
        id: nextIds.products++,
        inStock: true, // default
        ...request.body,
        createdAt: new Date().toISOString()
    };
    products.push(product);
    return reply.status(201).send(product);
});

fastify.put('/api/products/:id', { schema: { body: productBodySchema } }, async (request, reply) => {
    const id = parseInt(request.params.id);
    const index = products.findIndex(p => p.id === id);
    if (index === -1) return reply.status(404).send({ error: 'Product not found' });

    if (!categories.some(c => c.id === request.body.categoryId)) {
        return reply.status(400).send({ error: 'Category not found' });
    }

    products[index] = { ...products[index], ...request.body };
    return products[index];
});

fastify.delete('/api/products/:id', async (request, reply) => {
    const index = products.findIndex(p => p.id === parseInt(request.params.id));
    if (index === -1) return reply.status(404).send({ error: 'Product not found' });
    products.splice(index, 1);
    return reply.status(204).send();
});

// --- User Routes ---

fastify.get('/api/users', async (request) => {
    let result = [...users];
    const { role } = request.query;
    if (role) result = result.filter(u => u.role === role);
    return result;
});

fastify.get('/api/users/:id', async (request, reply) => {
    const user = users.find(u => u.id === parseInt(request.params.id));
    if (!user) return reply.status(404).send({ error: 'User not found' });
    return user;
});

fastify.post('/api/users', { schema: { body: userBodySchema } }, async (request, reply) => {
    const { email } = request.body;
    if (users.some(u => u.email === email)) {
        return reply.status(409).send({ error: 'Email already exists' });
    }
    const user = {
        id: nextIds.users++,
        role: 'customer', // default
        ...request.body,
        createdAt: new Date().toISOString()
    };
    users.push(user);
    return reply.status(201).send(user);
});

fastify.put('/api/users/:id', { schema: { body: userBodySchema } }, async (request, reply) => {
    const id = parseInt(request.params.id);
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return reply.status(404).send({ error: 'User not found' });

    const { email } = request.body;
    if (email && email !== users[index].email && users.some(u => u.email === email)) {
        return reply.status(409).send({ error: 'Email already exists' });
    }

    users[index] = { ...users[index], ...request.body };
    return users[index];
});

fastify.delete('/api/users/:id', async (request, reply) => {
    const index = users.findIndex(u => u.id === parseInt(request.params.id));
    if (index === -1) return reply.status(404).send({ error: 'User not found' });
    users.splice(index, 1);
    return reply.status(204).send();
});

// --- Start ---
const start = async () => {
    try {
        await fastify.listen({ port: 3000, host: '0.0.0.0' });
        console.log('REST API Server listening at http://localhost:3000');
    } catch (err) {
        process.exit(1);
    }
};

start();
