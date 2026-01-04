import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FileText, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const FillSurvey = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [survey, setSurvey] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [email, setEmail] = useState('');

  useEffect(() => {
    fetchSurvey();
  }, [id]);

  const fetchSurvey = async () => {
    try {
      const response = await axios.get(`${API}/surveys/${id}`);
      setSurvey(response.data);
      
      const initialAnswers = {};
      response.data.questions.forEach(q => {
        initialAnswers[q.id] = '';
      });
      setAnswers(initialAnswers);
    } catch (error) {
      toast.error('Survey not found');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const answersList = Object.entries(answers).map(([question_id, answer]) => ({
      question_id,
      answer
    }));

    const hasEmptyRequired = survey.questions.some(q => 
      q.required && !answers[q.id]?.trim()
    );

    if (hasEmptyRequired) {
      toast.error('Please answer all required questions');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API}/surveys/${id}/responses`, {
        respondent_email: email || null,
        answers: answersList
      });
      
      setSubmitted(true);
      toast.success('Response submitted successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit response');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Survey not found</h2>
          <p className="text-slate-600">This survey may have been deleted or the link is incorrect.</p>
        </div>
      </div>
    );
  }

  if (survey.status !== 'active') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Survey Closed</h2>
          <p className="text-slate-600">This survey is no longer accepting responses.</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="max-w-md w-full mx-auto px-6">
          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-12 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Thank You!</h2>
            <p className="text-base text-slate-600">Your response has been submitted successfully.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-2xl mx-auto px-6">
        <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-8 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-8 h-8 text-indigo-600" />
            <span className="text-xl font-bold text-slate-900">SurveyFlow</span>
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">{survey.title}</h1>
          <p className="text-base text-slate-600">{survey.description}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6">
            <label className="block text-sm font-medium text-slate-700 mb-2">Email (Optional)</label>
            <input
              data-testid="respondent-email-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-4 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
              placeholder="your@email.com"
            />
          </div>

          {survey.questions.map((question, index) => (
            <div
              key={question.id}
              className="bg-white border border-slate-100 shadow-sm rounded-xl p-6"
              data-testid={`question-${index}`}
            >
              <label className="block text-base font-medium text-slate-900 mb-4">
                {index + 1}. {question.text}
                {question.required && <span className="text-red-600 ml-1">*</span>}
              </label>

              {question.type === 'multiple_choice' ? (
                <div className="space-y-2">
                  {question.options.map((option, optIndex) => (
                    <label
                      key={optIndex}
                      className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all cursor-pointer"
                    >
                      <input
                        data-testid={`answer-radio-${index}-${optIndex}`}
                        type="radio"
                        name={question.id}
                        value={option}
                        checked={answers[question.id] === option}
                        onChange={(e) => setAnswers({ ...answers, [question.id]: e.target.value })}
                        className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                        required={question.required}
                      />
                      <span className="text-slate-700">{option}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  data-testid={`answer-textarea-${index}`}
                  value={answers[question.id]}
                  onChange={(e) => setAnswers({ ...answers, [question.id]: e.target.value })}
                  rows={4}
                  required={question.required}
                  className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  placeholder="Type your answer here..."
                />
              )}
            </div>
          ))}

          <button
            data-testid="submit-survey-btn"
            type="submit"
            disabled={submitting}
            className="w-full h-12 px-6 rounded-lg font-medium transition-all active:scale-95 bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Submitting...' : 'Submit Response'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default FillSurvey;