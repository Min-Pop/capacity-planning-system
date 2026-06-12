import { Link } from 'react-router-dom';

export function PersonalHome() {
    return (
        <div className="min-h-screen bg-[#f7f8fb] text-[#172033]">
            <header className="border-b border-[#e5e7eb] bg-white/90 backdrop-blur">
                <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
                    <div>
                        <div className="text-lg font-semibold">个人项目展示</div>
                        <div className="text-xs text-[#6b7280]">Personal Project Notes</div>
                    </div>
                    <nav className="flex items-center gap-4 text-sm text-[#4b5563]">
                        <a href="#about" className="hover:text-[#111827]">关于</a>
                        <a href="#projects" className="hover:text-[#111827]">项目</a>
                        <Link to="/login" className="rounded-md border border-[#d1d5db] px-3 py-1.5 hover:border-[#9ca3af] hover:text-[#111827]">
                            登录
                        </Link>
                    </nav>
                </div>
            </header>

            <main>
                <section className="mx-auto grid max-w-5xl gap-8 px-5 py-16 md:grid-cols-[1.1fr_0.9fr] md:items-center">
                    <div>
                        <p className="mb-4 text-sm font-medium text-[#2563eb]">个人学习与实践记录</p>
                        <h1 className="mb-5 text-4xl font-bold leading-tight tracking-normal text-[#111827] md:text-5xl">
                            记录一些数据看板、效率工具和前端实践
                        </h1>
                        <p className="max-w-2xl text-base leading-7 text-[#4b5563]">
                            这里用于展示个人在数据可视化、网页应用和自动化工具方面的学习成果。
                            内容以个人记录、界面实验和项目复盘为主，不提供经营性互联网信息服务。
                        </p>
                    </div>
                    <div className="rounded-lg border border-[#e5e7eb] bg-white p-6 shadow-sm">
                        <div className="mb-4 text-sm font-semibold text-[#111827]">近期关注</div>
                        <div className="space-y-4 text-sm text-[#4b5563]">
                            <div className="rounded-md bg-[#f3f4f6] p-4">
                                <div className="font-medium text-[#111827]">数据可视化</div>
                                <div className="mt-1">整理图表展示、筛选交互和信息层级。</div>
                            </div>
                            <div className="rounded-md bg-[#f3f4f6] p-4">
                                <div className="font-medium text-[#111827]">网页工具</div>
                                <div className="mt-1">尝试把常用表格流程做成更清晰的页面。</div>
                            </div>
                            <div className="rounded-md bg-[#f3f4f6] p-4">
                                <div className="font-medium text-[#111827]">学习笔记</div>
                                <div className="mt-1">记录部署、接口、样式和测试中的经验。</div>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="about" className="border-y border-[#e5e7eb] bg-white">
                    <div className="mx-auto max-w-5xl px-5 py-12">
                        <h2 className="mb-4 text-2xl font-semibold text-[#111827]">关于本站</h2>
                        <p className="max-w-3xl text-sm leading-7 text-[#4b5563]">
                            本站为个人非经营性网站，用于展示个人开发练习、数据看板样例和学习笔记。
                            如后续公开更多内容，将继续保持以个人学习、项目记录和技术实践为主。
                        </p>
                    </div>
                </section>

                <section id="projects" className="mx-auto max-w-5xl px-5 py-12">
                    <h2 className="mb-6 text-2xl font-semibold text-[#111827]">项目展示</h2>
                    <div className="grid gap-4 md:grid-cols-3">
                        {[
                            ['数据看板样例', '用图表和筛选器展示结构化数据。'],
                            ['表格整理工具', '把常见字段、导入和校验流程页面化。'],
                            ['部署记录', '记录服务器部署、备份和日常维护步骤。']
                        ].map(([title, desc]) => (
                            <div key={title} className="rounded-lg border border-[#e5e7eb] bg-white p-5 shadow-sm">
                                <div className="mb-2 font-semibold text-[#111827]">{title}</div>
                                <p className="text-sm leading-6 text-[#4b5563]">{desc}</p>
                            </div>
                        ))}
                    </div>
                </section>
            </main>

            <footer className="border-t border-[#e5e7eb] bg-white">
                <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-6 text-xs text-[#6b7280] md:flex-row md:items-center md:justify-between">
                    <span>Copyright 2026 Personal Project Notes</span>
                    <span>ICP备案号和公安备案号将在备案通过后补充</span>
                </div>
            </footer>
        </div>
    );
}

export default PersonalHome;
