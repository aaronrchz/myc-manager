import os
from weasyprint import HTML
from sqlmodel import Session, select
from app.models import Sale
import uuid
from app.models import Sale, SaleItem, Product, User  # Asegúrate de importar User también
from decimal import Decimal

def generate_sale_ticket_pdf(sale_id: uuid.UUID, session: Session):
    # 1. Recuperamos el encabezado de la venta
    sale = session.get(Sale, sale_id)
    if not sale:
        print(f"Venta no encontrada: {sale_id}")
        return
        
    # 2. Recuperamos los datos del usuario/operador para el ticket
    user = session.get(User, sale.user_id)
    user_display = user.email if user else f"ID: {sale.user_id}"
        
    # 3. Traemos los SaleItems Y sus Productos asociados en una sola consulta (JOIN)
    # Seleccionamos tuplas de (SaleItem, Product) para tener toda la info a la mano
    statement = (
        select(SaleItem, Product)
        .join(Product, SaleItem.product_id == Product.id)
        .where(SaleItem.sale_id == sale_id)
    )
    sale_entries = session.exec(statement).all()

    # 4. Armamos las filas de la tabla iterando sobre los resultados de la DB
    table_rows = ""
    
    # Cada elemento de sale_entries es una tupla: (db_sale_item, db_product)
    for sale_item, product in sale_entries:
        # Nota: En tu SaleItem guardas la cantidad original en el movimiento físico, 
        # pero si necesitas la cantidad directo de la transacción de venta, 
        # usamos el log del movimiento o la cantidad que venga ligada.
        # Asumiendo que tu flujo tiene la cantidad mapeada en el movimiento o en la estructura,
        # si necesitas jalar la cantidad del movimiento asociado, puedes traerla, 
        # o si sale_item asume una cantidad por renglón, la calculamos. 
        # (Para la V0, si no guardas cantidad en SaleItem, la recuperamos del log o asumimos los datos)
        
        # OJO: Si necesitas la cantidad exacta que se descontó, podemos meter el Movement al JOIN,
        # pero para mantenerlo simple y como el Movement ya lo cruzamos con el product_id:
        from app.models import Movement
        movement = session.get(Movement, sale_item.movement_id)
        quantity = movement.quantity if movement else Decimal("1.00")
        
        # En las ventas, la cantidad en 'movement' se guarda positiva o negativa según tu lógica, 
        # aseguramos que se pinte positiva en el ticket usando abs()
        display_qty = abs(quantity)
        
        subtotal_item = display_qty * sale_item.unit_price_at_sale
        
        table_rows += f"""
        <tr>
            <td style="font-family: monospace; color: #64748b;">{product.sku}</td>
            <td><strong>{product.name}</strong></td>
            <td style="text-align: right; font-weight: bold;">{display_qty:.2f}</td>
            <td style="text-align: right;">${sale_item.unit_price_at_sale:,.2f}</td>
        </tr>
        """

    # 5. HTML con estilos CSS (Ajustado para WeasyPrint)
    html_template = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            @page {{
                size: A4;
                margin: 20mm 15mm;
            }}
            body {{
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                color: #1e293b;
                line-height: 1.5;
                font-size: 10pt;
            }}
            .header {{
                text-align: center;
                border-bottom: 2px dashed #cbd5e1;
                padding-bottom: 15px;
                margin-bottom: 20px;
            }}
            .brand-title {{ font-size: 20pt; font-weight: bold; margin: 0; }}
            .subtitle {{ font-size: 9pt; color: #64748b; margin: 0; }}
            
            .metadata-table {{ width: 100%; margin-bottom: 25px; border-collapse: collapse; }}
            .metadata-label {{ font-weight: bold; color: #475569; width: 30%; padding: 4px 0; }}
            .metadata-value {{ color: #1e293b; padding: 4px 0; }}
            
            .items-table {{ width: 100%; border-collapse: collapse; margin-bottom: 30px; }}
            .items-table th {{ border-bottom: 2px solid #0f172a; text-align: left; padding: 8px 4px; font-size: 9pt; color: #475569; }}
            .items-table td {{ padding: 10px 4px; border-bottom: 1px solid #e2e8f0; }}
            
            .totals-container {{ width: 100%; margin-top: 10px; border-top: 2px dashed #cbd5e1; padding-top: 15px; }}
            .total-row {{ width: 50%; margin-left: auto; margin-bottom: 6px; display: table; }}
            .total-cell {{ display: table-cell; font-size: 10pt; }}
            .total-value {{ text-align: right; font-weight: bold; }}
            .grand-total {{ font-size: 14pt; color: #b45309; border-top: 1px solid #0f172a; padding-top: 6px; }}
        </style>
    </head>
    <body>
        <div class="header">
            <h1 class="brand-title">SISTEMA INVENTARIO V0</h1>
            <p class="subtitle">Comprobante Oficial de Venta POS</p>
        </div>

        <table class="metadata-table">
            <tr>
                <td class="metadata-label">No. Ticket:</td>
                <td class="metadata-value" style="font-family: monospace; font-weight: bold;">TICKET-{str(sale.id)[:8].upper()}</td>
            </tr>
            <tr>
                <td class="metadata-label">Operador:</td>
                <td class="metadata-value">{user_display}</td>
            </tr>
            <tr>
                <td class="metadata-label">Fecha / Hora:</td>
                <td class="metadata-value">{sale.created_at.strftime('%Y-%m-%d %H:%M:%S')} UTC</td>
            </tr>
            <tr>
                <td class="metadata-label">Método de Pago:</td>
                <td class="metadata-value">{sale.payment_type.value if hasattr(sale.payment_type, 'value') else sale.payment_type}</td>
            </tr>
        </table>

        <table class="items-table">
            <thead>
                <tr>
                    <th style="width: 20%;">SKU</th>
                    <th style="width: 50%;">Descripción</th>
                    <th style="width: 15%; text-align: right;">Cantidad</th>
                    <th style="width: 15%; text-align: right;">Precio U.</th>
                </tr>
            </thead>
            <tbody>
                {table_rows}
            </tbody>
        </table>

        <div class="totals-container">
            <div class="total-row">
                <div class="total-cell">Subtotal:</div>
                <div class="total-value">${sale.subtotal:,.2f}</div>
            </div>
            <div class="total-row">
                <div class="total-cell">IVA (16%):</div>
                <div class="total-value">${sale.iva:,.2f}</div>
            </div>
            <div class="total-row grand-total">
                <div class="total-cell" style="font-weight: bold;">TOTAL:</div>
                <div class="total-value" style="color: #b45309;">${sale.total:,.2f} M.N.</div>
            </div>
        </div>
    </body>
    </html>
    """

    # 6. Escribimos el PDF en la ruta de estáticos
    output_path = f"/app/static/tickets/ticket_{sale.id}.pdf"
    HTML(string=html_template).write_pdf(output_path)
    print(f"✓ Ticket PDF generado con éxito en: {output_path}")