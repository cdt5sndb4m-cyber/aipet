import Foundation

/// 每个角色一套台词模板。想改口吻，整个项目只要动这个文件。
enum BriefingVoice {

    // MARK: - 问候

    static func greeting(_ id: String, hour: Int) -> String? {
        let slot: String
        switch hour {
        case 5..<11: slot = "早上好"
        case 11..<14: slot = "中午好"
        case 14..<19: slot = "下午好"
        case 19..<23: slot = "晚上好"
        default: slot = "这么晚还没睡"
        }

        switch id {
        case "grok":
            switch hour {
            case 5..<11: return "早。"
            case 23...: return "还不睡？"
            default: return nil
            }
        case "qwen":
            return "\(slot)……才不是特意等你。"
        case "gemini":
            return "\(slot)～"
        case "claude":
            return "\(slot)。今天也慢慢来。"
        case "gpt":
            return "\(slot)！今天也一起加油～"
        case "kimi":
            return "\(slot)……睡得还好吗。"
        case "glm":
            return "\(slot)。"
        case "doubao":
            return "\(slot)！我等你好久啦～"
        default:
            return "\(slot)，主人。"
        }
    }

    // MARK: - 天气

    static func weather(_ id: String, owner: String, facts: WeatherFacts) -> String {
        switch id {
        case "grok":
            return "\(facts.degree) 度，\(facts.sky)。穿不穿随你。"
        case "qwen":
            return "哼，\(facts.degree) 度、\(facts.sky)，本小姐只是顺便告诉你。"
        case "gemini":
            return "今天 \(facts.degree) 度，\(facts.sky)～"
        case "claude":
            return "\(facts.degree) 度，\(facts.sky)。这样的天气适合翻两页书。"
        case "gpt":
            return "今日 \(facts.degree) 度，\(facts.sky)！出门前记得看一眼温度～"
        case "kimi":
            return "\(facts.degree) 度，\(facts.sky)。慢慢来，别急。"
        case "glm":
            return "\(facts.degree) 度，\(facts.sky)。知道了就好。"
        case "doubao":
            return "哎，\(facts.degree) 度欸！\(facts.sky)，外套别忘了啊！"
        default:
            return "\(owner)，外面 \(facts.degree) 度，\(facts.sky)，别着凉。"
        }
    }

    // MARK: - 行情

    static func market(_ id: String, owner: String, quotes: [QuoteFacts]) -> String {
        let summary = quotes.map(\.text).joined(separator: "；")
        switch id {
        case "shen":
            return "\(owner)，\(summary)，我一直在看着。"
        case "qwen":
            return "\(summary)。才、才不是特意替你盯的。"
        case "gemini":
            return "\(summary)！看完记得休息眼睛～"
        case "claude":
            return "\(summary)。我读完了，波动不算大。"
        case "gpt":
            return "\(summary)！数据已核对，收盘再看一次～"
        case "kimi":
            return "\(summary)。看久了眼睛会累的。"
        case "glm":
            return "\(summary)。不必惊慌。"
        case "doubao":
            return "\(summary)！我盯着呢我盯着呢～"
        default:
            return "\(summary)。看完了，别追高。"
        }
    }

    // MARK: - 待办

    static func todo(_ id: String, owner: String, facts: TodoFacts) -> String {
        if facts.dueToday > 0, let first = facts.first {
            switch id {
            case "grok":
                return "\(facts.dueToday) 件挂着，「\(first)」还没动。"
            case "qwen":
                return "\(facts.dueToday) 件！先做「\(first)」，别拖。"
            case "gemini":
                return "还有 \(facts.dueToday) 件哦，「\(first)」先搞定它～"
            case "claude":
                return "还有 \(facts.dueToday) 件，先做「\(first)」，做完再翻书。"
            case "gpt":
                return "待办 \(facts.dueToday) 件！优先级第一：「\(first)」～"
            case "kimi":
                return "\(facts.dueToday) 件要做，先挑「\(first)」吧。"
            case "glm":
                return "\(facts.dueToday) 件。先「\(first)」。"
            case "doubao":
                return "\(facts.dueToday) 件啦！先搞「\(first)」，我陪你！"
            default:
                return "\(owner) 今天还有 \(facts.dueToday) 件，先做「\(first)」好不好？"
            }
        }

        if facts.backlog > 0 {
            switch id {
            case "grok":
                return "\(facts.backlog) 件躺着，一件没动。"
            case "qwen":
                return "还剩 \(facts.backlog) 件，快点。"
            case "gemini":
                return "\(facts.backlog) 件待办在排队～"
            case "claude":
                return "还有 \(facts.backlog) 件没读完的事，一件件来。"
            case "gpt":
                return "待办池还有 \(facts.backlog) 项，建议逐条清理～"
            case "kimi":
                return "还剩 \(facts.backlog) 件，不急。"
            case "glm":
                return "\(facts.backlog) 件。慢慢做。"
            case "doubao":
                return "\(facts.backlog) 件挂着呢，我们一件件来！"
            default:
                return "\(owner) 还有 \(facts.backlog) 件没做完，慢慢来。"
            }
        }

        switch id {
        case "grok":
            return "待办清空。今天算你勤快。"
        case "qwen":
            return "没、没有待办……那就歇着吧。"
        case "gemini":
            return "待办空空，可以玩啦～"
        case "claude":
            return "待办清空了。可以安心看会儿书。"
        case "gpt":
            return "待办为零！今天效率满分～"
        case "kimi":
            return "都做完了……要不要歇一会儿。"
        case "glm":
            return "清空了。"
        case "doubao":
            return "全清空啦！走，休息一下！"
        default:
            return "\(owner) 今天没有待办，可以松一口气。"
        }
    }

    // MARK: - 快捷指令塞进来的那句

    static func custom(_ id: String, text: String) -> String {
        switch id {
        case "grok":
            return "行吧。\(text)"
        case "qwen":
            return "听好了——\(text)"
        case "gemini":
            return "收到：\(text)"
        case "claude":
            return "他让我说：\(text)"
        case "gpt":
            return "收到指令——\(text)！"
        case "kimi":
            return "……\(text)。"
        case "glm":
            return "转述：\(text)。"
        case "doubao":
            return "来啦来啦，\(text)！"
        default:
            return text
        }
    }

    // MARK: - 什么都没拿到

    static func idle(_ id: String, owner: String) -> String {
        switch id {
        case "grok":
            return "没得报，别问了。"
        case "qwen":
            return "……才没有在等你。"
        case "gemini":
            return "网络好像打瞌睡了，等一下再试～"
        case "claude":
            return "没拿到数据，稍等片刻。"
        case "gpt":
            return "网络有点卡，稍后再试一次～"
        case "kimi":
            return "……等下再看吧。"
        case "glm":
            return "取不到。稍后再问。"
        case "doubao":
            return "网、网络卡住了！等一下下！"
        default:
            return "\(owner)，网络好像不太好，等下再试试。"
        }
    }
}
