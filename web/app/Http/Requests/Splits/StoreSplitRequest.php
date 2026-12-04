<?php

namespace App\Http\Requests\Splits;

use App\Models\Asset;
use Illuminate\Foundation\Http\FormRequest;

class StoreSplitRequest extends FormRequest
{
    public function authorize(): bool
    {
        $asset = Asset::find($this->input('source_asset_id'));

        return $asset === null || ($this->user()?->can('view', $asset) ?? false);
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'source_asset_id' => ['required', 'exists:assets,id'],
            'mode' => ['required', 'in:fixed,smart'],
            'clip_length' => ['nullable', 'integer', 'min:5', 'max:600'],
            'snap_to_pause' => ['nullable', 'boolean'],
            'keep_last_short' => ['nullable', 'boolean'],
            'min_len' => ['nullable', 'integer', 'min:5', 'max:300'],
            'max_len' => ['nullable', 'integer', 'min:10', 'max:600'],
            'max_clips' => ['nullable', 'integer', 'min:1', 'max:50'],
            'frame' => ['nullable', 'in:original,9_16,1_1'],
            'format' => ['nullable', 'string'],
            'auto_captions' => ['nullable', 'boolean'],
            'logo_regions' => ['nullable', 'array', 'max:4'],
            'logo_regions.*.x' => ['required', 'numeric', 'min:0', 'max:1'],
            'logo_regions.*.y' => ['required', 'numeric', 'min:0', 'max:1'],
            'logo_regions.*.w' => ['required', 'numeric', 'gt:0', 'max:1'],
            'logo_regions.*.h' => ['required', 'numeric', 'gt:0', 'max:1'],
            'rights_confirmed' => ['exclude_without:logo_regions', 'accepted'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'rights_confirmed.accepted' => 'Confirm you own this video or have permission to edit it before removing logos.',
            'logo_regions.max' => 'You can remove up to 4 logos per video.',
        ];
    }
}
