<?php

namespace App\Http\Requests\Splits;

use App\Models\Asset;
use App\Models\Clip;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdateClipRequest extends FormRequest
{
    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'string', 'max:255'],
            'selected' => ['sometimes', 'boolean'],
            'start_ms' => ['sometimes', 'integer', 'min:0'],
            'end_ms' => ['sometimes', 'integer', 'gt:start_ms'],
            'cover_ms' => ['sometimes', 'integer', 'min:0'],
            'thumbnail_data' => ['sometimes', 'nullable', 'string', 'max:5000000'],
        ];
    }

    /**
     * @return array<int, \Closure(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if (! $this->has('end_ms') || $validator->errors()->isNotEmpty()) {
                    return;
                }

                $clip = Clip::with('split.sourceAsset')->find($this->route('id'));
                $sourceAsset = $clip?->split?->sourceAsset;
                $sourceDuration = $sourceAsset instanceof Asset ? (float) $sourceAsset->duration : 0.0;

                if ($sourceDuration > 0 && (int) $this->input('end_ms') > (int) round($sourceDuration * 1000)) {
                    $validator->errors()->add('end_ms', 'End time is past the end of the video.');
                }
            },
        ];
    }
}
