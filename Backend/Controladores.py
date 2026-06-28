from ModelUsuario import ModelUsuarios
from flask_login import LoginManager

from flask import Flask, jsonify, request
from flask_cors import CORS
from ModelProducto import ModelProductos
productos = ModelProductos()

app = Flask(__name__)
app.config['SECRET_KEY'] = '7110c8ae51a4b5af97be6534caef90e4bb9bdcb3380af008f90b23a5d1616bf319bc298105da20fe'

CORS(app)
usuarios = ModelUsuarios()

@app.route('/login', methods=['POST'])
def loginUsuario():
    email = request.json['email']
    password = request.json['password']
    resultado = usuarios.verificarUsuario(email, password)
    return jsonify({"mensaje": resultado})

@app.route('/usuarios', methods=['GET'])
def listar_usuarios():
    return jsonify(usuarios.obtener_usuarios())

@app.route('/usuario/<int:id>', methods=['GET'])
def listar_usuario(id):
    return jsonify(usuarios.obtener_usuario(id))

@app.route('/nuevo_usuario', methods=['POST'])
def crear_usuario():
    nombre = request.json['nombre']
    email = request.json['email']
    contrasena = request.json['contrasena']

    usuarios.insertar_usuario(nombre, email, contrasena)
    return jsonify({"mensaje": "USUARIO CREADO EXITOSAMENTE"})

@app.route('/actualizar_usuario/<int:id>', methods=['PUT'])
def actualizar_usuario(id):
    data = request.json
    nombre = data.get('nombre')
    email = data.get('email')
    contrasena = data.get('contrasena')

    if nombre is None and email is None and contrasena is None:
        return jsonify({"error": "NO SE PROPORCIONARON DATOS PARA ACTUALIZAR"}), 400

    usuario_existente = usuarios.obtener_usuario(id)

    if usuario_existente:
        usuarios.actualizar_usuario(id, nombre, email, contrasena)
        return jsonify({"mensaje": "USUARIO ACTUALIZADO CORRECTAMENTE"})
    else:
        return jsonify({"error": "EL USUARIO NO EXISTE"}), 404

@app.route('/eliminar_usuario/<int:id>', methods=['DELETE'])
def eliminar_usuario(id):
    if usuarios.obtener_usuario(id):
        usuarios.eliminar_usuario(id)
        return jsonify({"mensaje": "USUARIO ELIMINADO CORRECTAMENTE"})
    else:
        return jsonify({"error": "EL USURIO NO EXISTE"}), 404
@app.route('/productos', methods=['GET'])
def listar_productos():
    return jsonify(productos.obtener_productos())

@app.route('/producto/<int:id>', methods=['GET'])
def listar_producto_id(id):
    p = productos.obtener_producto(id)
    if p:
        return jsonify(p)
    return jsonify({"error": "PRODUCTO NO ENCONTRADO"}), 404

@app.route('/nuevo_producto', methods=['POST'])
def crear_producto():
    d = request.json
    productos.insertar_producto(
        d['nombre'], d.get('descripcion', ''),
        d['precio'], d.get('stock', 0)
    )
    return jsonify({"mensaje": "PRODUCTO CREADO EXITOSAMENTE"})

@app.route('/actualizar_producto/<int:id>', methods=['PUT'])
def actualizar_producto(id):
    p = productos.obtener_producto(id)
    if not p:
        return jsonify({"error": "EL PRODUCTO NO EXISTE"}), 404
    d = request.json
    productos.actualizar_producto(
        id,
        d.get('nombre',      p[1]),
        d.get('descripcion', p[2]),
        d.get('precio',      p[3]),
        d.get('stock',       p[4])
    )
    return jsonify({"mensaje": "PRODUCTO ACTUALIZADO CORRECTAMENTE"})

@app.route('/eliminar_producto/<int:id>', methods=['DELETE'])
def eliminar_producto(id):
    if not productos.obtener_producto(id):
        return jsonify({"error": "EL PRODUCTO NO EXISTE"}), 404
    productos.eliminar_producto(id)
    return jsonify({"mensaje": "PRODUCTO ELIMINADO CORRECTAMENTE"})

if __name__ == '__main__':
    app.run(debug=True)