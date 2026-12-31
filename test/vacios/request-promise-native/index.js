// targaryen (el simulador de las reglas) lo pide para bajar reglas de internet, cosa que acá no se hace. El original arrastra paquetes abandonados y con fallas.
const no = () => { throw new Error('Las pruebas no salen a internet'); };
module.exports = Object.assign(no, { get: no, post: no, put: no, delete: no });
