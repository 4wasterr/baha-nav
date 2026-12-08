<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('flood_corridors', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('node_code')->unique();
            $table->string('street');
            $table->string('segment');
            $table->string('area');
            $table->unsignedSmallInteger('water_depth_cm')->default(0);
            $table->string('depth_label')->default('Dry');
            $table->string('trend')->default('steady');
            $table->text('advisory')->nullable();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('observed_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('flood_corridors');
    }
};
