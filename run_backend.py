import uvicorn

if __name__ == "__main__":
    print("==================================================")
    print("  Vitalis AI Disease Detection Backend Starting   ")
    print("  URL: http://127.0.0.1:8000                      ")
    print("  Docs: http://127.0.0.1:8000/docs                ")
    print("==================================================")
    uvicorn.run("api_server:app", host="127.0.0.1", port=8000, reload=False)
