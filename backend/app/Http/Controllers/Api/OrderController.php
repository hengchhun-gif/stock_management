<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\OrderReceipt;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\SaleService;
use App\Services\StoreBranding;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

class OrderController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'min:1'],
            'quantity' => ['required', 'integer', 'between:1,1000000'],
            'unit_price' => ['required', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9]{8,15}$/'],
            'address' => ['required', 'string', 'max:1000'],
        ]);

        $product = Product::where('is_active', true)->findOrFail($data['product_id']);
        abort_if(bccomp($product->selling_price, (string) $data['unit_price'], 2) !== 0,
            409, 'The price changed. Reopen the product to review the new price.');

        // Only staff check inventory at confirmation. Pending requests do not reserve stock.
        $order = new Order($request->only(['name', 'phone', 'address', 'quantity']));
        $order->user_id = $request->user()->id;
        $order->product_id = $product->id;
        $order->product_name = $product->name;
        $order->size = $product->size;
        $order->unit_price = $product->selling_price;
        $order->total = bcmul($product->selling_price, (string) $data['quantity'], 2);
        $order->save();

        return response()->json(['id' => $order->id, 'status' => 'pending', 'total' => $order->total], 201);
    }

    public function index(Request $request)
    {
        $data = $request->validate(['status' => ['required', 'in:pending,confirmed,rejected']]);

        return Order::where('status', $data['status'])->orderByDesc('id')->paginate(20);
    }

    public function review(Request $request, int $id, SaleService $sales)
    {
        $status = $request->validate(['status' => ['required', 'in:confirmed,rejected']])['status'];

        return DB::transaction(function () use ($request, $id, $sales, $status) {
            $order = Order::lockForUpdate()->findOrFail($id);
            abort_if($order->status !== 'pending', 409, 'This order was already reviewed.');

            if ($status === 'confirmed') {
                $product = Product::where('is_active', true)->lockForUpdate()->find($order->product_id);
                abort_unless($product, 409, 'This product is no longer active.');
                abort_if(bccomp($product->selling_price, $order->unit_price, 2) !== 0
                    || $product->size !== $order->size || $product->name !== $order->product_name,
                    409, 'Product details or price changed. Contact the customer before requesting a new order.');

                $sale = $sales->create([
                    'items' => [$order->only(['product_id', 'quantity'])],
                    'note' => "Store order #{$order->id}",
                ], $request->user());
                $order->sale_id = $sale->id;
                DB::afterCommit(function () use ($order, $sale) {
                    try {
                        $email = User::findOrFail($order->user_id)->email;
                        Mail::to($email)->send(new OrderReceipt(
                            StoreBranding::publicData()['store_name'] ?? 'HH Store',
                            $sale->invoice_number,
                            $order->only(['id', 'product_name', 'size', 'quantity', 'unit_price', 'total']),
                        ));
                    } catch (\Throwable $error) {
                        report($error);
                    }
                });
            }
            $order->status = $status;
            $order->reviewed_by = $request->user()->id;
            $order->save();

            return $order;
        }, 3);
    }
}
