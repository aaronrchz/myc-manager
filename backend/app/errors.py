class BusinessLogicError(Exception):
    """Excepción base para errores de reglas de negocio del sistema."""
    def __init__(self, message: str):
        self.message = message
        super().__init__(self.message)

class InsufficientStockError(BusinessLogicError):
    """Levantada cuando una locación no tiene suficientes piezas de un producto."""
    def __init__(self, product_name: str, requested: float, available: float):
        self.product_name = product_name
        self.requested = requested
        self.available = available
        super().__init__(
            f"Stock insuficiente para '{product_name}'. Requerido: {requested}, Disponible: {available}"
        )