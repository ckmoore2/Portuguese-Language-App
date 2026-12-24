-- The desktop app: starts the local server, opens the browser, and stops the server when you quit.
property startLimit : 90 -- seconds
global isStarting, isQuitting -- a click or Quit can arrive while a start is still waiting
global openedAt

on server(command)
	return do shell script "/bin/bash " & quoted form of POSIX path of (path to resource "run.sh") & " " & command
end server

on openApp()
	if isStarting then return
	set isStarting to true
	try
		set state to server("status")
		if state does not start with "ready" then
			set progress total steps to -1
			set progress description to "Starting Mercury 3 Nine…"
			set progress additional description to "This can take up to a minute the first time."
			server("start")
			set deadline to (current date) + startLimit
			repeat
				if isQuitting then return
				set state to server("status")
				if state starts with "ready" then exit repeat
				if state is "stopped" then error "The server stopped while it was starting. Details are in .data/desktop/server.log in the project folder."
				if (current date) > deadline then error "The server is taking too long to start. Details are in .data/desktop/server.log in the project folder."
				delay 0.5
			end repeat
			set progress description to "Mercury 3 Nine is running"
			set progress additional description to "Quit this app to stop it."
		end if
		if isQuitting then return
		open location (text 7 thru -1 of state)
		set openedAt to current date
		set isStarting to false
	on error message number code
		if isQuitting then return
		if message contains "Operation not permitted" then set message to "macOS is blocking access to the project folder. Open System Settings, Privacy & Security, Files & Folders, and allow the Desktop folder for Mercury 3 Nine."
		if code is not -128 then
			activate
			display dialog message with title "Mercury 3 Nine" buttons {"OK"} default button "OK" with icon caution
		end if
		quit
	end try
end openApp

on run
	set isStarting to false
	set isQuitting to false
	set openedAt to (current date) - 60
	openApp()
end run

-- Clicking the icon again while it runs opens the page again.
on reopen
	-- macOS holds clicks made during a start and delivers them all at the end.
	if (current date) - openedAt > 2 then openApp()
end reopen

on idle
	return 3600
end idle

on quit
	set isQuitting to true
	try
		server("stop")
	end try
	continue quit
end quit
