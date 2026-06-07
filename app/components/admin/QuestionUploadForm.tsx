import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FaCloudUploadAlt, FaCheck, FaTimes } from 'react-icons/fa';
import { uploadQuestionsFromJson, parseJsonFile } from '~/utils/questionUploadService';

interface UploadResult {
  success: number;
  failed: number;
  errors: Map<number, string[]>;
}

const QuestionUploadForm: React.FC = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFile = async (file: File) => {
    if (!file.name.endsWith('.json')) {
      setError('Please upload a .json file');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const content = await file.text();
      const questions = parseJsonFile(content);

      if (questions.length === 0) {
        throw new Error('JSON file contains no questions');
      }

      // Upload questions
      const uploadResult = await uploadQuestionsFromJson(questions);
      setResult(uploadResult);

      if (uploadResult.failed > 0) {
        setError(`${uploadResult.failed} question(s) failed to upload`);
      } else {
        setError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload questions');
    } finally {
      setLoading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFile(files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Question Management</h1>

      {/* Upload Area */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${dragActive ? 'border-primary bg-primary/5' : 'border-base-300'
          }`}
      >
        <input
          type="file"
          accept=".json"
          onChange={handleFileInput}
          disabled={loading}
          id="file-input"
          className="hidden"
        />
        <label htmlFor="file-input" className="cursor-pointer">
          <div className="flex flex-col items-center gap-4">
            <FaCloudUploadAlt className="text-4xl text-primary" />
            <div>
              <p className="text-lg font-semibold">
                Drag and drop your JSON file here
              </p>
              <p className="text-sm text-base-content/60">
                or click to select a file
              </p>
            </div>
          </div>
        </label>
      </div>

      {/* File Format Info */}
      <div className="mt-6 p-4 bg-base-200 rounded-lg">
        <h3 className="font-semibold mb-2">JSON File Format:</h3>
        <p className="text-sm text-base-content/70 mb-2">
          Upload an array of questions or a single question object:
        </p>
        <pre className="text-xs overflow-auto bg-base-100 p-3 rounded">
          {`[
  {
    "qId": 1,
    "year": 2012,
    "paper": 1,
    "qNum": 1,
    "qText": "Question text...",
    "choices": ["A", "B", "C", "D"],
    "ans": "A",
    "tId": [101, 102],
    "hkPercent": 45.5,
    "isStatements": false,
    "statements": [],
    "hasImage": false
  }
]`}
        </pre>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-6 alert alert-error">
          <span>{error}</span>
        </div>
      )}

      {/* Upload Result */}
      {result && (
        <div className="mt-6 space-y-4">
          <div className="alert alert-success flex items-center gap-2">
            <FaCheck />
            <span>
              Successfully uploaded {result.success} question{result.success !== 1 ? 's' : ''}
            </span>
          </div>

          {result.failed > 0 && (
            <div className="alert alert-warning flex items-center gap-2">
              <FaTimes />
              <span>
                Failed to upload {result.failed} question{result.failed !== 1 ? 's' : ''}
              </span>
            </div>
          )}

          {/* Error Details */}
          {result.errors.size > 0 && (
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Error Details:</h4>
              <div className="bg-base-200 p-3 rounded-lg max-h-64 overflow-y-auto space-y-2">
                {Array.from(result.errors.entries()).map(([index, errors]) => (
                  <div key={index} className="text-sm">
                    <p className="font-mono font-semibold text-error">
                      Question {index}:
                    </p>
                    <ul className="list-disc list-inside ml-2 text-base-content/70">
                      {errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => setResult(null)}
            className="btn btn-sm btn-outline"
          >
            Upload Another File
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <span className="loading loading-spinner loading-lg" />
          <p>Processing questions...</p>
        </div>
      )}

      {/* Upload Instructions */}
      <div className="mt-8 p-4 bg-info/10 rounded-lg border border-info/30">
        <h4 className="font-semibold mb-2 flex items-center gap-2">
          <span className="badge badge-info">INFO</span>
          Upload Instructions
        </h4>
        <ul className="text-sm space-y-1 text-base-content/70">
          <li>• Each question must have a unique qId (used as Firestore document ID)</li>
          <li>• All required fields must be present: qId, year, paper, qNum, qText, choices, ans, tId, hkPercent</li>
          <li>• tId should be an array of topic IDs</li>
          <li>• choices should be an array of choice strings</li>
          <li>• Optional fields: statements, hasImage, isStatements</li>
          <li>• Upload multiple questions at once in an array</li>
        </ul>
      </div>
    </div>
  );
};

export default QuestionUploadForm;
