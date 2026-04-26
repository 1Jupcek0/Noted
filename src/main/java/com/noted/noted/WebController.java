package com.noted.noted;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class WebController {

    @GetMapping("/")
    public String getInboxPage() {
        return "index";
    }

    @GetMapping("/Project")
    public String getProjectPage() {
        return "Project";
    }

    @GetMapping("/Account")
    public String getAccountPage() {
        return "Account";
    }

    @GetMapping("/Calendar")
    public String getCalendarPage() {
        return "Calendar";
    }

    @GetMapping("/Login")
    public String getLoginPage() {
        return "Login";
    }

    @GetMapping("/Search")
    public String getSearchPage() {
        return "Search";
    }
}