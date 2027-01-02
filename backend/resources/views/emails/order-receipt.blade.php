<!doctype html>
<html lang="en">
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Order #{{ $order['id'] }} confirmed</title>
</head>
<body style="margin:0;background:#f1f5f9;color:#0f172a;font:16px/1.5 Arial,sans-serif;padding:16px">
    <div style="max-width:520px;margin:auto;background:white;border-radius:12px;padding:24px;overflow-wrap:anywhere">
        <strong style="color:#1d4ed8">{{ $storeName }}</strong>
        <h1 style="font-size:22px">Order #{{ $order['id'] }} confirmed</h1>
        <p>Thank you for your order!</p>
        <p style="color:#475569">Invoice {{ $invoice }}</p>
        <hr style="border:0;border-top:1px solid #cbd5e1">
        <p><strong>{{ $order['product_name'] }}</strong><br>
            Size {{ $order['size'] }}<br>
            {{ $order['quantity'] }} × ${{ $order['unit_price'] }} each
        </p>
        <p style="font-size:20px"><strong>Total USD ${{ $order['total'] }}</strong></p>
    </div>
</body>
</html>
