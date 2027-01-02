<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;

class OrderReceipt extends Mailable
{
    public function __construct(
        public string $storeName,
        public string $invoice,
        public array $order,
    ) {}

    public function build(): static
    {
        return $this->subject("{$this->storeName} – Order #{$this->order['id']} confirmed")
            ->view('emails.order-receipt');
    }
}
