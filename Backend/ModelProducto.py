from ConexionBasedatos import ConexionMysql

class ModelProductos:
    def __init__(self):
        self.mibasededatos = ConexionMysql()
        self.conexion = self.mibasededatos.conexion
        self.cursor   = self.mibasededatos.cursor

    def obtener_productos(self):
        self.cursor.execute("SELECT * FROM productos")
        return self.cursor.fetchall()

    def obtener_producto(self, id):
        self.cursor.execute("SELECT * FROM productos WHERE id=%s", (id,))
        return self.cursor.fetchone()

    def insertar_producto(self, nombre, descripcion, precio, stock):
        sql = "INSERT INTO productos (nombre, descripcion, precio, stock) VALUES (%s,%s,%s,%s)"
        self.cursor.execute(sql, (nombre, descripcion, precio, stock))
        self.conexion.commit()

    def actualizar_producto(self, id, nombre, descripcion, precio, stock):
        sql = "UPDATE productos SET nombre=%s, descripcion=%s, precio=%s, stock=%s WHERE id=%s"
        self.cursor.execute(sql, (nombre, descripcion, precio, stock, id))
        self.conexion.commit()

    def eliminar_producto(self, id):
        self.cursor.execute("DELETE FROM productos WHERE id=%s", (id,))
        self.conexion.commit()