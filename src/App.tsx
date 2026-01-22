import React, { useState, useMemo } from 'react';
import { 
  LayoutDashboard, 
  List, 
  Search, 
  RotateCcw, 
  FileDown, 
  Plus, 
  ChevronLeft,
  ChevronDown,
  MoreHorizontal,
  Bell,
  Check,
  Send,
  Zap,
  Mail,
  FileText,
  MessageCircle,
  Camera,
  Printer,
  X
} from 'lucide-react';
import { golfCourses } from './data';
import type { GolfCourse } from './data';
import clsx from 'clsx';

type CampaignType = 'EMAIL_CAMPAIGN' | 'FAX_SENDING' | 'KAKAO_PROMO' | 'INSTA_PROMO' | null;
type TemplateType = 'login' | 'erp' | 'event' | 'general' | null;

function App() {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Campaign State
  const [activeCampaign, setActiveCampaign] = useState<CampaignType>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Filtered Data based on Campaign & Template
  const filteredCourses = useMemo(() => {
    let data = golfCourses;

    // 1. 캠페인별 1차 필터링
    if (activeCampaign === 'EMAIL_CAMPAIGN') {
      data = data.filter(c => c.email && c.email !== '-');
    } else if (activeCampaign === 'FAX_SENDING') {
      data = data.filter(c => c.fax && c.fax !== '-');
    }

    // 2. 템플릿별 2차 필터링
    if (activeCampaign === 'EMAIL_CAMPAIGN' && selectedTemplate) {
      if (selectedTemplate === 'login') {
        data = data.filter(c => !c.managerName);
      } else if (selectedTemplate === 'erp') {
        data = data.filter(c => c.erp === 'N');
      }
      // event, general은 추가 필터 없음
    }

    // 3. 검색어 필터링
    if (searchTerm) {
      data = data.filter(c => c.name.includes(searchTerm));
    }

    return data;
  }, [activeCampaign, selectedTemplate, searchTerm]);

  // UI Handlers
  const handleCampaignClick = (campaign: CampaignType) => {
    if (activeCampaign === campaign) {
      setActiveCampaign(null);
      setSelectedTemplate(null);
    } else {
      setActiveCampaign(campaign);
      setSelectedTemplate(null);
    }
  };

  const handleTemplateSelect = (template: TemplateType) => {
    setSelectedTemplate(template);
  };

  const openSendModal = (courseName: string, email: string) => {
    handleSendEmail('general', { name: courseName, email: email });
  };

  const handleSendEmail = async (templateType: 'login' | 'erp' | 'event' | 'general', targetOverride?: {name: string, email: string}) => {
    const target = targetOverride; 
    if (!target) return false;
    
    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: 'hbmp.ny@gmail.com', // 테스트용 고정
          courseName: target.name,
          templateType: templateType,
        }),
      });
      return response.ok;
    } catch (error) {
      console.error(error);
      return false;
    }
  };

  // 일괄 발송 실행
  const executeCampaign = async () => {
    if (!activeCampaign) return;

    // 팩스 발송
    if (activeCampaign === 'FAX_SENDING') {
      if (!confirm(`총 ${filteredCourses.length}건 팩스 발송하시겠습니까?`)) return;
      setIsProcessing(true);
      setTimeout(() => {
        setIsProcessing(false);
        alert('팩스 발송 요청 완료 (테스트)');
      }, 2000);
      return;
    }

    // 이메일 발송
    if (activeCampaign === 'EMAIL_CAMPAIGN') {
      if (!selectedTemplate) {
        alert('발송할 템플릿을 선택해주세요.');
        return;
      }

      if (!confirm(`총 ${filteredCourses.length}명에게 메일을 발송하시겠습니까?`)) return;

      setIsProcessing(true);
      let successCount = 0;
      for (const course of filteredCourses) {
        const success = await handleSendEmail(selectedTemplate, { name: course.name, email: course.email! });
        if (success) successCount++;
      }
      setIsProcessing(false);
      alert(`${successCount}건 발송 완료`);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 relative">
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden w-full">
        <div className="flex-1 overflow-auto p-8">
          
          {/* 1. Campaign Tabs */}
          <div className="mb-6">
            <div className="flex gap-3">
              <button 
                onClick={() => handleCampaignClick('EMAIL_CAMPAIGN')}
                className={clsx(
                  "px-4 py-3 rounded-xl border flex items-center gap-2 transition-all shadow-sm text-left group hover:shadow-md",
                  activeCampaign === 'EMAIL_CAMPAIGN' 
                    ? "bg-indigo-50 border-indigo-200 ring-1 ring-indigo-500" 
                    : "bg-white border-slate-200 hover:border-indigo-300"
                )}
              >
                <div className={clsx(
                  "w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold transition-colors",
                  activeCampaign === 'EMAIL_CAMPAIGN' ? "bg-indigo-600" : "bg-slate-400 group-hover:bg-indigo-500"
                )}>
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <span className={clsx("block font-bold text-sm", activeCampaign === 'EMAIL_CAMPAIGN' ? "text-indigo-700" : "text-slate-700")}>
                    이메일 발송
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">이메일 보유 (템플릿 선택)</span>
                </div>
                {activeCampaign === 'EMAIL_CAMPAIGN' && <Check className="w-4 h-4 ml-auto text-indigo-600" />}
              </button>

              <button 
                onClick={() => handleCampaignClick('FAX_SENDING')}
                className={clsx(
                  "px-4 py-3 rounded-xl border flex items-center gap-2 transition-all shadow-sm text-left group hover:shadow-md",
                  activeCampaign === 'FAX_SENDING' 
                    ? "bg-orange-50 border-orange-200 ring-1 ring-orange-500" 
                    : "bg-white border-slate-200 hover:border-orange-300"
                )}
              >
                <div className={clsx(
                  "w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold transition-colors",
                  activeCampaign === 'FAX_SENDING' ? "bg-orange-500" : "bg-slate-400 group-hover:bg-orange-500"
                )}>
                  <Printer className="w-4 h-4" />
                </div>
                <div>
                  <span className={clsx("block font-bold text-sm", activeCampaign === 'FAX_SENDING' ? "text-orange-700" : "text-slate-700")}>
                    ERP 미연동 관리
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">ERP 미연동 + 담당자 보유</span>
                </div>
                {activeCampaign === 'FAX_SENDING' && <Check className="w-4 h-4 ml-auto text-orange-600" />}
              </button>

              <button className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-slate-600 flex items-center gap-2 transition-all shadow-sm group hover:border-yellow-300">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-100 text-slate-400 group-hover:bg-yellow-100 group-hover:text-yellow-600 transition-colors">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <span className="block font-bold text-sm text-slate-600 group-hover:text-slate-800">카톡 채널 미등록</span>
                  <span className="text-[10px] text-slate-400">카톡 채널 미등록 대상</span>
                </div>
              </button>

              <button className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-slate-600 flex items-center gap-2 transition-all shadow-sm group hover:border-pink-300">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-100 text-slate-400 group-hover:bg-pink-100 group-hover:text-pink-600 transition-colors">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <span className="block font-bold text-sm text-slate-600 group-hover:text-slate-800">인스타 홍보</span>
                  <span className="text-[10px] text-slate-400">인스타 미등록 대상</span>
                </div>
              </button>
            </div>
          </div>

          {/* 2. Action Bar (Inline Template Selection) */}
          {activeCampaign === 'EMAIL_CAMPAIGN' && (
            <div className="mb-8 border border-indigo-100 bg-white shadow-sm rounded-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 flex items-center h-16">
              {/* Left: Status */}
              <div className="px-6 py-4 flex items-center gap-2 border-r border-slate-100 bg-slate-50/50 h-full min-w-[140px]">
                <div className="text-sm font-bold text-slate-700">
                  대상: <span className="text-indigo-600 font-extrabold">{filteredCourses.length}개</span>
                </div>
              </div>

              {/* Middle: Template Selection (Segmented Control Style) */}
              <div className="flex-1 flex items-center justify-start px-6 gap-1 h-full">
                {[
                  { id: 'login', label: '1. 회사소개서' },
                  { id: 'erp', label: '2. ERP계약 유도' },
                  { id: 'event', label: '3. 이벤트/SNS 홍보' },
                  { id: 'general', label: '4. 전체 메일' }
                ].map((tpl) => (
                  <button 
                    key={tpl.id}
                    onClick={() => handleTemplateSelect(tpl.id as TemplateType)}
                    className={clsx(
                      "px-4 py-2 rounded-md text-xs font-bold transition-all border",
                      selectedTemplate === tpl.id
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-md transform scale-105"
                        : "bg-white border-slate-200 text-slate-500 hover:border-indigo-300 hover:text-indigo-600"
                    )}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              {/* Right: Execute Button */}
              <div className="pr-4 pl-4 border-l border-slate-100 h-full flex items-center">
                <button 
                  onClick={executeCampaign}
                  disabled={isProcessing || !selectedTemplate || filteredCourses.length === 0}
                  className={clsx(
                    "px-6 py-2 rounded-lg text-sm font-bold text-white shadow-md transition-all flex items-center gap-2",
                    (!selectedTemplate || filteredCourses.length === 0)
                      ? "bg-slate-300 cursor-not-allowed"
                      : "bg-indigo-600 hover:bg-indigo-700 active:scale-95"
                  )}
                >
                  {isProcessing ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      발송 중...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 fill-white" />
                      {filteredCourses.length}건 일괄 실행
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Fax Action Bar */}
          {activeCampaign === 'FAX_SENDING' && (
            <div className="mb-8 border border-orange-100 bg-white shadow-sm rounded-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 flex items-center h-16">
              <div className="px-6 py-4 flex items-center gap-2 border-r border-slate-100 bg-slate-50/50 h-full min-w-[140px]">
                <div className="text-sm font-bold text-slate-700">
                  대상: <span className="text-orange-600 font-extrabold">{filteredCourses.length}개</span>
                </div>
              </div>

              <div className="flex-1 flex items-center justify-start px-6 gap-1 h-full">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-4">SELECT TEMPLATE</span>
                <button 
                  onClick={() => handleTemplateSelect('erp')} // 임시로 erp 템플릿 사용
                  className={clsx(
                    "px-4 py-2 rounded-md text-xs font-bold transition-all border",
                    selectedTemplate === 'erp'
                      ? "bg-orange-500 border-orange-500 text-white shadow-md transform scale-105"
                      : "bg-white border-slate-200 text-slate-500 hover:border-orange-200 hover:text-orange-600"
                  )}
                >
                  1. ERP 계약서 발송
                </button>
              </div>

              <div className="pr-4 pl-4 border-l border-slate-100 h-full flex items-center">
                <button 
                  onClick={executeCampaign}
                  disabled={isProcessing || !selectedTemplate || filteredCourses.length === 0}
                  className={clsx(
                    "px-6 py-2 rounded-lg text-sm font-bold text-white shadow-md transition-all flex items-center gap-2",
                    (!selectedTemplate || filteredCourses.length === 0)
                      ? "bg-slate-300 cursor-not-allowed"
                      : "bg-orange-500 hover:bg-orange-600 active:scale-95"
                  )}
                >
                  {isProcessing ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      발송 중...
                    </>
                  ) : (
                    <>
                      <Printer className="w-4 h-4" />
                      {filteredCourses.length}건 팩스 전송
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* 3. Data Table */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="flex justify-end gap-2 p-3 border-b border-slate-100 bg-white">
              <button 
                onClick={() => {
                  setSearchTerm('');
                  setActiveCampaign(null);
                  setSelectedTemplate(null);
                }}
                className="flex items-center px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                필터 초기화
              </button>
              <button className="flex items-center px-3 py-1.5 text-xs font-medium text-blue-600 bg-white border border-blue-100 rounded hover:bg-blue-50 transition-colors">
                <FileDown className="w-3.5 h-3.5 mr-1.5" />
                PDF 다운로드
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1200px] border-collapse text-[11px]">
                <thead className="bg-[#f8f9fa] text-slate-600 font-semibold">
                  <tr>
                    <Th>NO.</Th>
                    <Th>골프장 정보</Th>
                    <Th>담당자 정보</Th>
                    <Th>이벤트</Th>
                    <Th>이메일</Th>
                    <Th>인스타주소</Th>
                    <Th>카톡주소</Th>
                    <Th>팩스</Th>
                    <Th>대표전화</Th>
                    <Th>ERP</Th>
                    <Th>연단체</Th>
                    <Th>월단체</Th>
                    <Th>관리</Th>
                  </tr>
                  {/* Inline Filter Row */}
                  <tr className="bg-white">
                    <td className="px-2 py-1.5 border-r border-b border-slate-200 text-center">
                      <div className="w-3 h-3 border border-slate-300 rounded mx-auto bg-white"></div>
                    </td>
                    <td className="px-2 py-1.5 border-r border-b border-slate-200">
                      <div className="flex gap-1">
                        <div className="relative flex-1 min-w-[120px]">
                          <input 
                            type="text" 
                            placeholder="검색" 
                            className="w-full pl-2 pr-2 py-1 text-[11px] border border-slate-200 rounded-sm focus:outline-none focus:border-blue-500"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                          />
                        </div>
                        <select className="w-14 py-1 text-[11px] border border-slate-200 rounded-sm focus:outline-none bg-white">
                          <option>OFF</option>
                          <option>ON</option>
                        </select>
                      </div>
                    </td>
                    <td className="px-2 py-1.5 border-r border-b border-slate-200">
                      <select className="w-full py-1 text-[11px] border border-slate-200 rounded-sm focus:outline-none bg-white">
                        <option>담당자</option>
                      </select>
                    </td>
                    <td className="px-2 py-1.5 border-r border-b border-slate-200">
                      <select className="w-full py-1 text-[11px] border border-slate-200 rounded-sm focus:outline-none bg-white">
                        <option>이벤트</option>
                      </select>
                    </td>
                    <td className="px-2 py-1.5 border-r border-b border-slate-200">
                      <select className="w-full py-1 text-[11px] border border-slate-200 rounded-sm focus:outline-none bg-white">
                        <option>등록</option>
                      </select>
                    </td>
                    <td className="px-2 py-1.5 border-r border-b border-slate-200">
                      <select className="w-full py-1 text-[11px] border border-slate-200 rounded-sm focus:outline-none bg-white">
                        <option>인스타</option>
                      </select>
                    </td>
                    <td className="px-2 py-1.5 border-r border-b border-slate-200">
                      <select className="w-full py-1 text-[11px] border border-slate-200 rounded-sm focus:outline-none bg-white">
                        <option>카톡</option>
                      </select>
                    </td>
                    <td className="px-2 py-1.5 border-r border-b border-slate-200">
                      <select className="w-full py-1 text-[11px] border border-slate-200 rounded-sm focus:outline-none bg-white">
                        <option>팩스</option>
                      </select>
                    </td>
                    <td className="px-2 py-1.5 border-r border-b border-slate-200">
                      <select className="w-full py-1 text-[11px] border border-slate-200 rounded-sm focus:outline-none bg-white">
                        <option>ERP</option>
                      </select>
                    </td>
                    <td className="px-2 py-1.5 border-r border-b border-slate-200" colSpan={4}></td>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {filteredCourses.map((course, idx) => (
                    <tr key={course.id} className={clsx(
                      "hover:bg-blue-50 transition-colors",
                      idx % 2 === 0 ? "bg-white" : "bg-[#fcfcfc]"
                    )}>
                      
                      <td className="px-2 py-2 border-r border-b border-slate-100 text-center first:border-l w-16">
                        <div className="flex items-center justify-center gap-2">
                          <input type="checkbox" className="w-3 h-3 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                          <span className="text-[10px] text-slate-400">{course.id}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100">
                        <div className="flex items-center">
                          {course.managerName && (
                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2 flex-shrink-0"></span>
                          )}
                          <span className={clsx(
                            "text-xs truncate",
                            course.managerName ? "text-slate-800 font-bold" : "text-slate-500"
                          )}>{course.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-xs">
                        {course.managerName ? (
                          <div className="flex flex-col">
                            <span className="text-slate-900 font-medium">{course.managerName}</span>
                            <span className="text-slate-400 text-[10px] mt-0.5">{course.managerPhone}</span>
                          </div>
                        ) : (
                          <span className="text-slate-300 block text-center">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-center">
                        <StatusBadge active={course.isEvent} />
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-xs text-slate-600 truncate max-w-[150px]">
                        {course.email || <span className="text-slate-300 text-center block">-</span>}
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-xs text-slate-400 truncate max-w-[100px]">
                         {course.insta ? (
                           <a href={course.insta} className="text-slate-500 hover:text-blue-600 underline">Link</a>
                         ) : <span className="text-center block">-</span>}
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-xs text-slate-400 truncate max-w-[100px]">
                         {course.kakao ? (
                           <a href={course.kakao} className="text-slate-500 hover:text-blue-600 underline">Link</a>
                         ) : <span className="text-center block">-</span>}
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-xs text-slate-600 text-center">
                        {course.fax || '-'}
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-xs text-slate-700 text-center font-medium">
                        {course.mainPhone || '-'}
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-center">
                        <StatusBadge active={course.erp === 'Y'} />
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-center">
                        <StatusBadge active={course.annualTeam === 'Y'} />
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-center">
                        <StatusBadge active={course.monthlyTeam === 'Y'} />
                      </td>
                      <td className="px-3 py-2 border-r border-b border-slate-100 text-center last:border-r">
                        <div className="flex items-center justify-center gap-1">
                           <button className="px-2 py-1 bg-white border border-slate-200 text-slate-600 text-[10px] font-bold rounded hover:bg-slate-50">
                             상세
                           </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold text-xs">
                  <tr>
                    <td colSpan={2} className="px-4 py-3 text-slate-600 text-right border-r border-slate-200">TOTAL ({filteredCourses.length})</td>
                    <td colSpan={12} className="px-4 py-3 text-blue-600 text-left bg-blue-50/30">
                      {filteredCourses.length.toLocaleString()} 건 조회됨
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-2 py-3 text-center text-[11px] font-semibold text-slate-600 tracking-wider whitespace-nowrap bg-[#f8f9fa] border-r border-b border-slate-200 first:border-l">
      {children}
    </th>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span className={clsx(
      "text-xs font-bold",
      active ? "text-emerald-500" : "text-slate-300"
    )}>
      {active ? 'Y' : 'N'}
    </span>
  );
}

export default App;
