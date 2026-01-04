import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { ArrowLeft, Copy, ExternalLink } from 'lucide-react';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import { toast } from 'sonner';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const chartColors = ['#4F46E5', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'];

const SurveyResults = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getAuthHeader } = useAuth();
  const [survey, setSurvey] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [surveyRes, analyticsRes, responsesRes] = await Promise.all([
        axios.get(`${API}/surveys/${id}`),
        axios.get(`${API}/surveys/${id}/analytics`, { headers: getAuthHeader() }),
        axios.get(`${API}/surveys/${id}/responses`, { headers: getAuthHeader() })
      ]);
      
      setSurvey(surveyRes.data);
      setAnalytics(analyticsRes.data);
      setResponses(responsesRes.data);
    } catch (error) {
      toast.error('Failed to load survey results');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    const link = `${window.location.origin}/s/${id}`;
    navigator.clipboard.writeText(link);
    toast.success('Survey link copied!');
  };

  const openSurvey = () => {
    window.open(`/s/${id}`, '_blank');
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
        <div className="max-w-7xl mx-auto px-6 py-4">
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

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 mb-2">{survey.title}</h1>
          <p className="text-base text-slate-600 mb-4">{survey.description}</p>
          <div className="flex gap-2">
            <button
              data-testid="copy-link-btn"
              onClick={copyLink}
              className="flex items-center gap-2 h-9 px-4 rounded-lg font-medium transition-all bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm"
            >
              <Copy className="w-4 h-4" />
              Copy Link
            </button>
            <button
              data-testid="open-survey-btn"
              onClick={openSurvey}
              className="flex items-center gap-2 h-9 px-4 rounded-lg font-medium transition-all bg-indigo-600 text-white hover:bg-indigo-700 text-sm"
            >
              <ExternalLink className="w-4 h-4" />
              Open Survey
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6">
            <p className="text-sm font-medium text-slate-500">Total Responses</p>
            <p className="text-3xl font-semibold text-slate-900 mt-2">{analytics.total_responses}</p>
          </div>
          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6">
            <p className="text-sm font-medium text-slate-500">Questions</p>
            <p className="text-3xl font-semibold text-slate-900 mt-2">{survey.questions.length}</p>
          </div>
          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6">
            <p className="text-sm font-medium text-slate-500">Completion Rate</p>
            <p className="text-3xl font-semibold text-slate-900 mt-2">{analytics.completion_rate.toFixed(0)}%</p>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-semibold text-slate-900">Question Analytics</h2>
          
          {analytics.question_analytics.map((qa, index) => (
            <div
              key={qa.question_id}
              className="bg-white border border-slate-100 shadow-sm rounded-xl p-6"
              data-testid={`analytics-card-${index}`}
            >
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                {index + 1}. {qa.question_text}
              </h3>

              {qa.question_type === 'multiple_choice' ? (
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Bar
                      data={{
                        labels: qa.responses.map(r => r.option),
                        datasets: [{
                          label: 'Responses',
                          data: qa.responses.map(r => r.count),
                          backgroundColor: chartColors,
                          borderRadius: 8
                        }]
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                          legend: { display: false },
                          title: { display: false }
                        },
                        scales: {
                          y: {
                            beginAtZero: true,
                            ticks: { stepSize: 1 }
                          }
                        }
                      }}
                    />
                  </div>
                  <div>
                    <Doughnut
                      data={{
                        labels: qa.responses.map(r => r.option),
                        datasets: [{
                          data: qa.responses.map(r => r.count),
                          backgroundColor: chartColors,
                          borderWidth: 2,
                          borderColor: '#fff'
                        }]
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                          legend: {
                            position: 'bottom',
                            labels: {
                              padding: 15,
                              font: { size: 12 }
                            }
                          }
                        }
                      }}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <h4 className="text-sm font-medium text-slate-700 mb-3">Response Distribution</h4>
                    <div className="space-y-2">
                      {qa.responses.map((r, i) => (
                        <div key={i} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                          <span className="text-sm text-slate-700">{r.option}</span>
                          <span className="text-sm font-semibold text-slate-900">{r.count} responses</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {qa.responses.length === 0 ? (
                    <p className="text-sm text-slate-500 italic">No responses yet</p>
                  ) : (
                    qa.responses.map((r, i) => (
                      <div key={i} className="p-4 bg-slate-50 rounded-lg">
                        <p className="text-sm text-slate-700">{r.answer}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {responses.length > 0 && (
          <div className="mt-8">
            <h2 className="text-2xl font-semibold text-slate-900 mb-4">All Responses</h2>
            <div className="bg-white border border-slate-100 shadow-sm rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-medium text-slate-700">Date</th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-slate-700">Email</th>
                      <th className="px-6 py-3 text-left text-sm font-medium text-slate-700">Answers</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {responses.map((response, index) => (
                      <tr key={response.id} data-testid={`response-row-${index}`}>
                        <td className="px-6 py-4 text-sm text-slate-700">
                          {new Date(response.submitted_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-700">
                          {response.respondent_email || 'Anonymous'}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-700">
                          {response.answers.length} answers
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SurveyResults;