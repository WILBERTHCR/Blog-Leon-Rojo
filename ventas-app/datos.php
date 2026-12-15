<?php
// Datos de negocio de la app de ventas (no son secretos; el navegador no puede leer este archivo, solo api.php).
// Decididos por Wilberth el 7 dic 2026.
return [
    // Metas mensuales de venta facturada SIN IVA (restando notas de crédito), por usuario de Odoo (nombre exacto).
    // Bono (7 dic 2026): ₡60.000 al llegar al 100 % de la meta o pasarla, Y que el vencido de más de 30 días de su cartera no suba frente al inicio del mes.
    'metas' => [
        // Promedio facturado set–nov 2026 + 8 % (decidido 7 dic 2026)
        'Randall Morales' => 30300000,
        'Jose Elizondo'   => 16000000,
        'Allan Gutierrez' => 10300000,
    ],
    'bono_pct'   => 1.00,
    'bono_monto' => 60000,

    // Sorteo navideño 2026: un cupón por cada ₡75.000 CON IVA en una sola compra (no se acumula entre compras), entre estas fechas.
    'cupon' => [
        'desde' => '2026-10-26', 'hasta' => '2026-12-19', 'monto' => 75000,
        // Clientes que no participan (se compara con el nombre, sin mayúsculas ni tildes)
        'excluir' => ['colono', 'lagar', 'gravilias', 'alpra', 'mostrador', 'contado'],
    ],

    // Productos héroe: si el cliente nunca los ha comprado en 12 meses, la app se lo sugiere al agente.
    // Productos que NO salen en el catálogo de la app (pedido del usuario, 7 dic 2026). Siguen activos en Odoo.
    'ocultar' => [
        413, 334,              // Aceite Relleno 1/4 y Galón
        483, 25, 666, 335,     // Acido Control Litro, Galón, Pichinga y Estañón
        409,                   // Alcohol Multiuso 1/2 Litro
        51,                    // Alguicida Litro
        58,                    // Bactrol-500 Pichinga
        216,                   // Jabón Líquido para Manos 1/2 Litro
        1487, 1488, 1489,      // Malla Avícola (todas)
        314,                   // Máscara de Soldar Climax
        1061,                  // Plástico para Paletizar 4x60x500
    ],

    'heroes' => [
        ['nombre' => 'Vinagre de Limpieza', 'buscar' => 'vinagre de limpieza'],
        ['nombre' => 'Desengrasante Industrial', 'buscar' => 'desengrasante industrial'],
        ['nombre' => 'ALUX-500 Limpiador de Aluminio', 'buscar' => 'limpiador de aluminio'],
    ],

    // Kits: ids de product.product en Odoo. 'costo' = costo real con 38 % de gastos (hoja Precios 2027, 4 dic 2026).
    // El kit solo se ofrece si al cliente le falta al menos un producto del kit (12 meses) y si,
    // con el regalo, el kit deja al menos 'min_ganancia' sobre el costo con los precios de la lista del cliente.
    'min_ganancia' => 0.35,
    'kits' => [
        ['id' => 'piscinas', 'nombre' => 'Kit Piscinas',
         'items' => [[97, 1347.50], [110, 1261.43], [98, 1272.30]],
         'regalo' => [111, 290.12]],
        ['id' => 'vinagre', 'nombre' => 'Kit Vinagre surtido',
         'items' => [[1536, 930.53], [1540, 930.53], [1541, 930.53]], // naranja y manzana: mismo costo que limón (por confirmar)
         'regalo' => [1538, 741.02]],
        ['id' => 'auto', 'nombre' => 'Kit Auto',
         'items' => [[283, 1141.07], [469, 672.31], [241, 1235.23]],
         'regalo' => [20, 263.21]],
        ['id' => 'taller', 'nombre' => 'Kit Taller',
         'items' => [[146, 1017.75], [230, 1331.61], [126, 1175.94]],
         'regalo' => [467, 688.28]],
    ],

    'sinpe' => '8994-4763',
    'contado_term' => 1,   // id del plazo «Immediate Payment» en Odoo (pedidos de contado)
    // Cuentas para pagar (las mismas de la Factura LEON ROJO), todas a nombre de Químicas ARJI WGAC S.A.
    'cuentas' => [
        ['Banco Nacional', 'CR33015104710010010454'],
        ['Banco de Costa Rica', 'CR87015201001020950841'],
        ['BAC San José', 'CR32010200009353085363'],
    ],
    'mensaje_estado' => 'Buenas, le compartimos su estado de cuenta con Químicas ARJI al {fecha}. Cualquier consulta, con gusto le ayudamos.',
];
