<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    /**
     * Submit a public copyright or abuse report.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => 'required|string|in:copyright,abuse',
            'reporter_name' => 'required|string|max:100',
            'reporter_email' => 'required|email|max:150',
            'url_or_user' => 'required|string|max:1000',
            'reason' => 'required|string|max:5000',
        ]);

        $report = Report::create([
            'type' => $validated['type'],
            'reporter_name' => $validated['reporter_name'],
            'reporter_email' => $validated['reporter_email'],
            'url_or_user' => $validated['url_or_user'],
            'reason' => $validated['reason'],
            'status' => 'new',
        ]);

        return response()->json([
            'message' => 'Thank you for submitting your report. Our trust and safety team will review it promptly.',
            'report_id' => $report->id,
        ], 201);
    }
}
