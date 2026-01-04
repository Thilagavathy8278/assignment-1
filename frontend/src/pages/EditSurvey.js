import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Plus, Trash2, ArrowLeft, Save } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const EditSurvey = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getAuthHeader } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState([]);
  const [status, setStatus] = useState('active');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSurvey();
  }, [id]);

  const fetchSurvey = async () => {
    try {
      const response = await axios.get(`${API}/surveys/${id}`);
      const survey = response.data;
      setTitle(survey.title);
      setDescription(survey.description);
      setQuestions(survey.questions);
      setStatus(survey.status);
    } catch (error) {
      toast.error('Failed to load survey');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = (type) => {
    const newQuestion = {
      id: `q-${Date.now()}`,
      type,
      text: '',
      options: type === 'multiple_choice' ? ['', ''] : null,
      required: true
    };
    setQuestions([...questions, newQuestion]);
  };

  const updateQuestion = (index, field, value) => {
    const updated = [...questions];
    updated[index][field] = value;
    setQuestions(updated);
  };

  const updateOption = (qIndex, optIndex, value) => {
    const updated = [...questions];
    updated[qIndex].options[optIndex] = value;
    setQuestions(updated);
  };

  const addOption = (qIndex) => {
    const updated = [...questions];
    updated[qIndex].options.push('');
    setQuestions(updated);
  };

  const removeOption = (qIndex, optIndex) => {
    const updated = [...questions];
    if (updated[qIndex].options.length > 2) {
      updated[qIndex].options.splice(optIndex, 1);
      setQuestions(updated);
    } else {
      toast.error('At least 2 options required');
    }
  };

  const removeQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (questions.length === 0) {
      toast.error('Add at least one question');
      return;
    }

    const hasEmptyQuestions = questions.some(q => !q.text.trim());
    if (hasEmptyQuestions) {
      toast.error('All questions must have text');
      return;
    }

    const hasEmptyOptions = questions.some(q => 
      q.type === 'multiple_choice' && q.options.some(opt => !opt.trim())
    );
    if (hasEmptyOptions) {
      toast.error('All options must be filled');
      return;
    }

    setSaving(true);
    try {
      await axios.put(`${API}/surveys/${id}`, {
        title,
        description,
        questions,
        status
      }, {
        headers: getAuthHeader()
      });
      
      toast.success('Survey updated successfully!');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to update survey');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <button
            data-testid="back-to-dashboard-btn"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 mb-2">Edit Survey</h1>
          <p className="text-base text-slate-600">Update your survey details and questions</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Survey Title *</label>
                <input
                  data-testid="survey-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full h-10 px-4 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  placeholder="e.g., Customer Satisfaction Survey"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Description *</label>
                <textarea
                  data-testid="survey-description-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={3}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  placeholder="Brief description of your survey"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
                <select
                  data-testid="survey-status-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full h-10 px-4 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                >
                  <option value="active">Active</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-semibold text-slate-900">Questions</h2>
              <div className="flex gap-2">
                <button
                  data-testid="add-multiple-choice-btn"
                  type="button"
                  onClick={() => addQuestion('multiple_choice')}
                  className="flex items-center gap-2 h-9 px-4 rounded-lg font-medium transition-all bg-indigo-600 text-white hover:bg-indigo-700 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Multiple Choice
                </button>
                <button
                  data-testid="add-short-answer-btn"
                  type="button"
                  onClick={() => addQuestion('short_answer')}
                  className="flex items-center gap-2 h-9 px-4 rounded-lg font-medium transition-all bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Short Answer
                </button>
              </div>
            </div>

            {questions.length === 0 ? (
              <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-12 text-center">
                <p className="text-slate-600 mb-4">No questions added yet. Click the buttons above to add questions.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {questions.map((question, qIndex) => (
                  <div
                    key={question.id}
                    className="bg-white border border-slate-100 shadow-sm rounded-xl p-6 question-card"
                    data-testid={`question-card-${qIndex}`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-sm font-medium text-slate-500">
                        Question {qIndex + 1} - {question.type === 'multiple_choice' ? 'Multiple Choice' : 'Short Answer'}
                      </span>
                      <button
                        data-testid={`delete-question-btn-${qIndex}`}
                        type="button"
                        onClick={() => removeQuestion(qIndex)}
                        className="text-red-600 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <input
                        data-testid={`question-text-input-${qIndex}`}
                        type="text"
                        value={question.text}
                        onChange={(e) => updateQuestion(qIndex, 'text', e.target.value)}
                        placeholder="Enter your question"
                        className="w-full h-10 px-4 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        required
                      />

                      {question.type === 'multiple_choice' && (
                        <div className="space-y-2">
                          <label className="block text-sm font-medium text-slate-700">Options</label>
                          {question.options.map((option, optIndex) => (
                            <div key={optIndex} className="flex gap-2">
                              <input
                                data-testid={`option-input-${qIndex}-${optIndex}`}
                                type="text"
                                value={option}
                                onChange={(e) => updateOption(qIndex, optIndex, e.target.value)}
                                placeholder={`Option ${optIndex + 1}`}
                                className="flex-1 h-10 px-4 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                                required
                              />
                              {question.options.length > 2 && (
                                <button
                                  data-testid={`remove-option-btn-${qIndex}-${optIndex}`}
                                  type="button"
                                  onClick={() => removeOption(qIndex, optIndex)}
                                  className="h-10 w-10 flex items-center justify-center rounded-lg transition-all hover:bg-red-50 text-red-600"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          ))}
                          <button
                            data-testid={`add-option-btn-${qIndex}`}
                            type="button"
                            onClick={() => addOption(qIndex)}
                            className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                          >
                            + Add Option
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-4">
            <button
              data-testid="cancel-btn"
              type="button"
              onClick={() => navigate('/dashboard')}
              className="flex-1 h-12 px-6 rounded-lg font-medium transition-all bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              data-testid="save-survey-btn"
              type="submit"
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 h-12 px-6 rounded-lg font-medium transition-all active:scale-95 bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-5 h-5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditSurvey;